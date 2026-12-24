const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Submission = require("../models/Submission");
const Challenge = require("../models/Challenge");
const Task = require("../models/Task");
const CodingActivity = require("../models/CodingActivity");
const Notification = require("../models/Notification");
const authMiddleware = require("../middleware/authMiddleware");
const { syncCertificatesForUser } = require("../utils/certificateHelper");

const router = express.Router();

function getOptionalUserId(req) {
    try {
        const authHeader = req.header("Authorization");
        if (!authHeader || !authHeader.startsWith("Bearer ")) return null;
        const token = authHeader.slice(7).trim();
        if (!token || !process.env.JWT_SECRET) return null;
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        return decoded?.userId ? String(decoded.userId) : null;
    } catch {
        return null;
    }
}

function getDateKey(date) {
    return date.toISOString().slice(0, 10);
}

function addDaysUTC(dateKey, amount) {
    const d = new Date(`${dateKey}T00:00:00.000Z`);
    d.setUTCDate(d.getUTCDate() + amount);
    return getDateKey(d);
}

// Get global leaderboard ranked by XP
router.get("/leaderboard", async (req, res) => {
    try {
        const currentUserId = getOptionalUserId(req);

        const [users, approvedCounts] = await Promise.all([
            User.find()
                .select("username points xp level")
                .sort({ xp: -1, points: -1, username: 1 })
                .lean(),
            Submission.aggregate([
                { $match: { status: "approved" } },
                { $group: { _id: "$user", count: { $sum: 1 } } }
            ])
        ]);

        const countMap = new Map(
            approvedCounts.map((item) => [String(item._id), item.count])
        );

        const leaderboard = users.map((user, index) => {
            const idStr = String(user._id);
            const xp = Math.max(0, Number(user.xp) || 0);
            const points = Math.max(0, Number(user.points) || 0);
            return {
                rank: index + 1,
                username: user.username,
                level: user.level || Math.floor(xp / 100) + 1,
                xp,
                points,
                completedTasks: countMap.get(idStr) || 0,
                isCurrentUser: Boolean(currentUserId && idStr === currentUserId)
            };
        });

        const currentUser =
            leaderboard.find((entry) => entry.isCurrentUser) || null;

        res.status(200).json({
            leaderboard,
            currentUser,
            totalUsers: leaderboard.length
        });
    } catch (error) {
        console.error("Leaderboard Error:", error);
        res.status(500).json({
            message: "Failed to load leaderboard"
        });
    }
});

// Get advanced dashboard analytics for the logged-in user
router.get("/dashboard-analytics", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.userId;

        const [
            user,
            joinedChallenges,
            allSubmissions,
            activities,
            badgeNotifications,
            certificates
        ] = await Promise.all([
            User.findById(userId).select("username email xp level points createdAt").lean(),
            Challenge.find({ participants: userId })
                .select("title category difficulty duration points creator createdAt")
                .sort({ createdAt: -1 })
                .lean(),
            Submission.find({ user: userId })
                .populate("task", "title points day")
                .populate("challenge", "title category")
                .sort({ updatedAt: -1 })
                .lean(),
            CodingActivity.find({ user: userId })
                .sort({ dateKey: 1 })
                .lean(),
            Notification.find({ user: userId, type: "badge" })
                .sort({ createdAt: -1 })
                .lean(),
            syncCertificatesForUser(userId)
        ]);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        // 1. Streak calculations
        const dateSet = new Set(
            activities
                .filter((a) => a.approvedSubmissions > 0)
                .map((a) => a.dateKey)
        );
        const today = getDateKey(new Date());

        let currentStreak = 0;
        let checkDate = dateSet.has(today) ? today : addDaysUTC(today, -1);
        while (dateSet.has(checkDate)) {
            currentStreak++;
            checkDate = addDaysUTC(checkDate, -1);
        }

        const sortedDates = [...dateSet].sort();
        let longestStreak = 0;
        let runningStreak = 0;
        let prevDate = null;
        for (const dk of sortedDates) {
            if (prevDate && addDaysUTC(prevDate, 1) === dk) {
                runningStreak++;
            } else {
                runningStreak = 1;
            }
            longestStreak = Math.max(longestStreak, runningStreak);
            prevDate = dk;
        }

        // 2. Submission & challenge progress statistics
        const approvedSubmissions = allSubmissions.filter(
            (s) => s.status === "approved"
        );
        const pendingSubmissions = allSubmissions.filter(
            (s) => s.status === "submitted"
        ).length;
        const rejectedSubmissions = allSubmissions.filter(
            (s) => s.status === "rejected"
        ).length;

        const approvalRate =
            allSubmissions.length > 0
                ? Math.round(
                      (approvedSubmissions.length / allSubmissions.length) * 100
                  )
                : 0;

        // Per-challenge completion progress
        const challengeIds = joinedChallenges.map((c) => c._id);
        const taskCounts = await Task.aggregate([
            { $match: { challenge: { $in: challengeIds } } },
            { $group: { _id: "$challenge", total: { $sum: 1 } } }
        ]);
        const taskCountMap = new Map(
            taskCounts.map((t) => [String(t._id), t.total])
        );

        const completedTaskByChallenge = new Map();
        for (const sub of approvedSubmissions) {
            const cId = String(sub.challenge?._id || sub.challenge);
            const tId = String(sub.task?._id || sub.task);
            if (!completedTaskByChallenge.has(cId)) {
                completedTaskByChallenge.set(cId, new Set());
            }
            completedTaskByChallenge.get(cId).add(tId);
        }

        let completedChallenges = 0;
        const challengeProgress = {};
        for (const ch of joinedChallenges) {
            const cId = String(ch._id);
            const totalTasks = taskCountMap.get(cId) || 0;
            const completedTasks = completedTaskByChallenge.get(cId)?.size || 0;
            const pct =
                totalTasks === 0
                    ? 0
                    : Math.min(100, Math.round((completedTasks / totalTasks) * 100));
            if (totalTasks > 0 && completedTasks >= totalTasks) {
                completedChallenges++;
            }
            challengeProgress[cId] = {
                challengeId: cId,
                challenge: ch.title,
                totalTasks,
                completedTasks,
                remainingTasks: Math.max(0, totalTasks - completedTasks),
                progressPercentage: pct
            };
        }

        // 3. Weekly progress (last 7 days UTC)
        const dailyMap = new Map();
        for (let i = 6; i >= 0; i--) {
            const dk = addDaysUTC(today, -i);
            const dObj = new Date(`${dk}T00:00:00.000Z`);
            dailyMap.set(dk, {
                date: dk,
                label: dObj.toLocaleDateString("en-US", {
                    weekday: "short",
                    timeZone: "UTC"
                }),
                fullDate: dObj.toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    timeZone: "UTC"
                }),
                submissions: 0,
                xpEarned: 0,
                pointsEarned: 0
            });
        }

        // 4. Monthly progress (last 6 months UTC)
        const monthlyMap = new Map();
        const now = new Date();
        for (let i = 5; i >= 0; i--) {
            const dObj = new Date(
                Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1)
            );
            const monthKey = dObj.toISOString().slice(0, 7);
            monthlyMap.set(monthKey, {
                monthKey,
                label: dObj.toLocaleDateString("en-US", {
                    month: "short",
                    timeZone: "UTC"
                }),
                fullDate: dObj.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                    timeZone: "UTC"
                }),
                submissions: 0,
                xpEarned: 0,
                pointsEarned: 0
            });
        }

        for (const sub of approvedSubmissions) {
            const dt = new Date(sub.updatedAt || sub.createdAt);
            const dk = getDateKey(dt);
            const mk = dk.slice(0, 7);
            const taskPts = Math.max(0, Number(sub.task?.points) || 0);
            const pts = sub.rewardsGranted
                ? Math.max(0, Number(sub.pointsAwarded) || 0)
                : taskPts;
            const xpVal = sub.rewardsGranted
                ? Math.max(0, Number(sub.xpAwarded) || 0)
                : Math.max(0, Number(sub.xpAwarded) || taskPts);

            if (dailyMap.has(dk)) {
                const bucket = dailyMap.get(dk);
                bucket.submissions += 1;
                bucket.xpEarned += xpVal;
                bucket.pointsEarned += pts;
            }
            if (monthlyMap.has(mk)) {
                const bucket = monthlyMap.get(mk);
                bucket.submissions += 1;
                bucket.xpEarned += xpVal;
                bucket.pointsEarned += pts;
            }
        }

        // 5. Achievement history timeline
        const achievementHistory = [];

        for (const cert of certificates) {
            achievementHistory.push({
                id: `cert-${cert._id}`,
                category: "certificate",
                icon: "🎓",
                title: `Certificate Earned: ${cert.challengeTitle}`,
                description: `Completed all ${cert.totalTasks} tasks · Code ${cert.certificateCode}`,
                date: cert.completedAt || cert.createdAt
            });
        }

        for (const notif of badgeNotifications) {
            achievementHistory.push({
                id: `badge-${notif._id}`,
                category: "badge",
                icon: "🏅",
                title: "Badge Unlocked",
                description: notif.message.replace(/^🎉\s*/, ""),
                date: notif.createdAt
            });
        }

        for (const sub of approvedSubmissions.slice(0, 8)) {
            const taskPts = Math.max(0, Number(sub.task?.points) || 0);
            const pts = sub.rewardsGranted
                ? Math.max(0, Number(sub.pointsAwarded) || 0)
                : taskPts;
            const xpVal = sub.rewardsGranted
                ? Math.max(0, Number(sub.xpAwarded) || 0)
                : Math.max(0, Number(sub.xpAwarded) || taskPts);
            achievementHistory.push({
                id: `task-${sub._id}`,
                category: "task",
                icon: "✅",
                title: sub.task?.title || "Task Completed",
                description: `${sub.challenge?.title || "Challenge"} · +${xpVal} XP · +${pts} pts`,
                date: sub.updatedAt || sub.createdAt
            });
        }

        achievementHistory.sort(
            (a, b) => new Date(b.date || 0) - new Date(a.date || 0)
        );

        const totalXP = Math.max(0, Number(user.xp) || 0);
        const totalActiveDays = dateSet.size;
        const avgXpPerActiveDay =
            totalActiveDays > 0 ? Math.round(totalXP / totalActiveDays) : 0;

        res.status(200).json({
            weeklyProgress: [...dailyMap.values()],
            monthlyProgress: [...monthlyMap.values()],
            learningStats: {
                totalXP,
                level: user.level || Math.floor(totalXP / 100) + 1,
                totalPoints: Math.max(0, Number(user.points) || 0),
                totalSubmissions: allSubmissions.length,
                approvedSubmissions: approvedSubmissions.length,
                pendingSubmissions,
                rejectedSubmissions,
                approvalRate,
                joinedChallenges: joinedChallenges.length,
                completedChallenges,
                certificatesEarned: certificates.length,
                currentStreak,
                longestStreak,
                totalActiveDays,
                avgXpPerActiveDay
            },
            challengeProgress,
            codingActivities: activities.map((a) => ({
                date: a.dateKey,
                count: a.approvedSubmissions
            })),
            achievementHistory: achievementHistory.slice(0, 15)
        });
    } catch (error) {
        console.error("Dashboard analytics error:", error);
        res.status(500).json({
            message: "Failed to load dashboard analytics"
        });
    }
});

// Get user achievements and XP badges
router.get("/achievements", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.userId;

        const [completedTasks, user] = await Promise.all([
            Submission.countDocuments({
                user: userId,
                status: "approved"
            }),
            User.findById(userId).select("username xp level points")
        ]);

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        const totalXP = Math.max(0, Number(user.xp) || 0);

        const badgeDefinitions = [
            {
                id: "beginner",
                name: "Beginner",
                description: "Completed your first task",
                icon: "🥉",
                type: "tasks",
                requirement: 1,
                progress: completedTasks
            },
            {
                id: "consistent-learner",
                name: "Consistent Learner",
                description: "Completed 5 tasks",
                icon: "🥈",
                type: "tasks",
                requirement: 5,
                progress: completedTasks
            },
            {
                id: "challenge-master",
                name: "Challenge Master",
                description: "Completed 10 tasks",
                icon: "🥇",
                type: "tasks",
                requirement: 10,
                progress: completedTasks
            },
            {
                id: "rising-learner",
                name: "Rising Learner",
                description: "Earned 100 XP",
                icon: "🌟",
                type: "xp",
                requirement: 100,
                progress: totalXP
            },
            {
                id: "xp-champion",
                name: "XP Champion",
                description: "Earned 500 XP",
                icon: "🏆",
                type: "xp",
                requirement: 500,
                progress: totalXP
            },
            {
                id: "xp-master",
                name: "XP Master",
                description: "Earned 1,000 XP",
                icon: "👑",
                type: "xp",
                requirement: 1000,
                progress: totalXP
            }
        ];

        const badges = badgeDefinitions.map((badge) => {
            const unlocked = badge.progress >= badge.requirement;

            return {
                ...badge,
                unlocked,
                progress: Math.min(badge.progress, badge.requirement),
                remaining: Math.max(0, badge.requirement - badge.progress)
            };
        });

        const achievements = badges
            .filter((badge) => badge.unlocked)
            .map(({ id, name, description, icon }) => ({
                id,
                name,
                description,
                icon
            }));

        res.status(200).json({
            username: user.username,
            completedTasks,
            totalXP,
            level: user.level || Math.floor(totalXP / 100) + 1,
            totalBadges: badges.length,
            unlockedBadges: achievements.length,
            achievements,
            badges
        });
    } catch (error) {
        console.error("Achievements Error:", error);

        res.status(500).json({
            message: "Failed to load achievements"
        });
    }
});

// Get logged-in user profile
router.get("/profile", authMiddleware, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId).select("-password");

        if (!user) {
            return res.status(404).json({
                message: "User not found"
            });
        }

        res.json(user);
    } catch (error) {
        console.error("Profile Error:", error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

module.exports = router;
