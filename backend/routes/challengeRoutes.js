const express = require("express");
const mongoose = require("mongoose");
const jwt = require("jsonwebtoken");
const Challenge = require("../models/Challenge");
const Task = require("../models/Task");
const Submission = require("../models/Submission");
const authMiddleware = require("../middleware/authMiddleware");
const { escapeRegex } = require("../middleware/security");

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


router.get("/search", async (req, res) => {
    try {
        const { q, category, difficulty, minDuration, maxDuration } = req.query;

        const filter = {};

        // Search title, description, or category (regex-escaped for safety)
        if (q && String(q).trim()) {
            const safeQuery = escapeRegex(String(q).trim());
            filter.$or = [
                { title: { $regex: safeQuery, $options: "i" } },
                { description: { $regex: safeQuery, $options: "i" } },
                { category: { $regex: safeQuery, $options: "i" } }
            ];
        }

        // Filter by category
        if (category && String(category).trim()) {
            const safeCategory = escapeRegex(String(category).trim());
            filter.category = { $regex: `^${safeCategory}$`, $options: "i" };
        }

        // Filter by difficulty
        if (difficulty) {
            const allowed = ["Beginner", "Intermediate", "Advanced"];

            if (!allowed.includes(difficulty)) {
                return res.status(400).json({
                    message: "Invalid difficulty. Use Beginner, Intermediate, or Advanced."
                });
            }

            filter.difficulty = difficulty;
        }

        // Filter by duration
        if (minDuration !== undefined || maxDuration !== undefined) {
            filter.duration = {};

            if (minDuration !== undefined) {
                filter.duration.$gte = Number(minDuration);
            }

            if (maxDuration !== undefined) {
                filter.duration.$lte = Number(maxDuration);
            }

            if (
                (minDuration !== undefined && (!Number.isFinite(Number(minDuration)) || Number(minDuration) < 0)) ||
                (maxDuration !== undefined && (!Number.isFinite(Number(maxDuration)) || Number(maxDuration) < 0)) ||
                (minDuration !== undefined && maxDuration !== undefined && Number(minDuration) > Number(maxDuration))
            ) {
                return res.status(400).json({
                    message: "Invalid duration range."
                });
            }
        }

        const challenges = await Challenge.find(filter)
            .populate("creator", "username email")
            .sort({ createdAt: -1 });

        res.status(200).json(challenges);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});



router.post("/", authMiddleware, async (req, res) => {
    try {
        const {
            title,
            description,
            category,
            difficulty,
            duration,
            points
        } = req.body;

        const cleanTitle = String(title || "").trim();
        const cleanDescription = String(description || "").trim();
        const cleanCategory = String(category || "").trim();
        const parsedDuration = Number(duration);
        const parsedPoints = Number(points);
        const allowedDifficulties = ["Beginner", "Intermediate", "Advanced"];

        if (!cleanTitle || !cleanDescription || !cleanCategory) {
            return res.status(400).json({
                message: "Title, description, and category are required"
            });
        }

        if (difficulty !== undefined && !allowedDifficulties.includes(difficulty)) {
            return res.status(400).json({
                message: "Invalid difficulty. Use Beginner, Intermediate, or Advanced."
            });
        }

        if (!Number.isFinite(parsedDuration) || parsedDuration < 1) {
            return res.status(400).json({
                message: "Duration must be a number of at least 1 day"
            });
        }

        if (points !== undefined && (!Number.isFinite(parsedPoints) || parsedPoints < 0)) {
            return res.status(400).json({
                message: "Points must be a non-negative number"
            });
        }

        const challenge = new Challenge({
            title: cleanTitle,
            description: cleanDescription,
            category: cleanCategory,
            difficulty: difficulty || "Beginner",
            duration: parsedDuration,
            points: points !== undefined ? parsedPoints : 100,
            creator: req.user.userId
        });

        await challenge.save();

        res.status(201).json({
            message: "Challenge created successfully",
            challenge
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});


// Get all challenges
router.get("/", async (req, res) => {
    try {
        const challenges = await Challenge.find()
            .populate("creator", "username email")
            .sort({ createdAt: -1 });

        res.status(200).json(challenges);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Join a challenge
router.post("/:id/join", authMiddleware, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        const challenge = await Challenge.findById(req.params.id);

        // Check if challenge exists
        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        const userId = req.user.userId;

        // Check if user already joined
        const alreadyJoined = challenge.participants.some(
            (participant) => participant.toString() === userId.toString()
        );

        if (alreadyJoined) {
            return res.status(400).json({
                message: "You already joined this challenge"
            });
        }

        // Add user to participants
        challenge.participants.push(userId);

        await challenge.save();

        res.status(200).json({
            message: "Successfully joined the challenge",
            participants: challenge.participants.length
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Leave a challenge
router.post("/:id/leave", authMiddleware, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        const challenge = await Challenge.findById(req.params.id);

        // Check if challenge exists
        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        const userId = req.user.userId;

        // Check if user has joined
        const hasJoined = challenge.participants.some(
            (participant) => participant.toString() === userId.toString()
        );

        if (!hasJoined) {
            return res.status(400).json({
                message: "You have not joined this challenge"
            });
        }

        // Remove user from participants
        challenge.participants = challenge.participants.filter(
            (participant) => participant.toString() !== userId.toString()
        );

        await challenge.save();

        res.status(200).json({
            message: "Successfully left the challenge",
            participants: challenge.participants.length
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Create a task for a challenge
router.post("/:challengeId/tasks", authMiddleware, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.challengeId)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        const challenge = await Challenge.findById(req.params.challengeId);

        // Check if challenge exists
        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        // Only challenge creator can add tasks
        if (challenge.creator.toString() !== req.user.userId.toString()) {
            return res.status(403).json({
                message: "Only the challenge creator can add tasks"
            });
        }

        const { title, description, day, points } = req.body;

        const task = new Task({
            challenge: challenge._id,
            title,
            description,
            day,
            points
        });

        await task.save();

        res.status(201).json({
            message: "Task created successfully",
            task
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Get all tasks for a challenge
router.get("/:challengeId/tasks", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.challengeId)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        const challenge = await Challenge.findById(req.params.challengeId);

        // Check if challenge exists
        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        const tasks = await Task.find({
            challenge: req.params.challengeId
        }).sort({ day: 1 });

        res.status(200).json(tasks);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Get all submissions for a challenge
router.get("/:challengeId/submissions", authMiddleware, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.challengeId)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        const challenge = await Challenge.findById(req.params.challengeId);

        // Check if challenge exists
        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        // Only challenge creator can see all submissions
        if (challenge.creator.toString() !== req.user.userId.toString()) {
            return res.status(403).json({
                message: "Only the challenge creator can view submissions"
            });
        }

        const submissions = await Submission.find({
            challenge: req.params.challengeId
        })
            .populate("user", "username email")
            .populate("task", "title day points")
            .sort({ createdAt: -1 });

        res.status(200).json(submissions);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Get user progress for a challenge
router.get("/:challengeId/progress", authMiddleware, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.challengeId)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        const challenge = await Challenge.findById(req.params.challengeId);

        // Check if challenge exists
        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        const userId = req.user.userId;

        // Total tasks in challenge
        const totalTasks = await Task.countDocuments({
            challenge: req.params.challengeId
        });

        // Completed distinct tasks (approved submissions)
        const completedTaskIds = await Submission.distinct("task", {
            challenge: req.params.challengeId,
            user: userId,
            status: "approved"
        });
        const completedTasks = completedTaskIds.length;

        // Remaining tasks
        const remainingTasks = Math.max(0, totalTasks - completedTasks);

        // Calculate percentage
        const progressPercentage =
            totalTasks === 0
                ? 0
                : Math.min(100, Math.round((completedTasks / totalTasks) * 100));

        res.status(200).json({
            challenge: challenge.title,
            totalTasks,
            completedTasks,
            remainingTasks,
            progressPercentage
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Get challenges joined by logged-in user
router.get("/my-challenges", authMiddleware, async (req, res) => {
    try {
        const challenges = await Challenge.find({
            participants: req.user.userId
        })
            .populate("creator", "username email")
            .sort({ createdAt: -1 });

        res.json(challenges);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Get user achievements
router.get("/achievements", authMiddleware, async (req, res) => {
try {
const userId = req.user.userId;


    // Count approved submissions of logged-in user
    const completedTasks = await Submission.countDocuments({
        user: userId,
        status: "approved"
    });

    const achievements = [];

    if (completedTasks >= 1) {
        achievements.push({
            name: "Beginner",
            description: "Completed your first task",
            icon: "🥉"
        });
    }

    if (completedTasks >= 5) {
        achievements.push({
            name: "Intermediate",
            description: "Completed 5 tasks",
            icon: "🥈"
        });
    }

    if (completedTasks >= 10) {
        achievements.push({
            name: "Champion",
            description: "Completed 10 tasks",
            icon: "🥇"
        });
    }

    res.status(200).json({
        completedTasks,
        achievements
    });

} catch (error) {
    console.log(error);

    res.status(500).json({
        message: "Server error"
    });
}


});

// Get Challenge Leaderboard (publicly viewable; highlights logged-in user if token provided)
router.get(
    "/:challengeId/leaderboard",
    async (req, res) => {
        try {
            const { challengeId } = req.params;

            if (!mongoose.isValidObjectId(challengeId)) {
                return res.status(400).json({
                    message: "Invalid challenge ID"
                });
            }

            const currentUserId = getOptionalUserId(req);

            // Find the challenge
            const challenge = await Challenge.findById(challengeId)
                .populate("participants", "username xp level points");

            if (!challenge) {
                return res.status(404).json({
                    message: "Challenge not found"
                });
            }

            const [submissions, totalTasks] = await Promise.all([
                Submission.find({
                    challenge: challengeId,
                    status: "approved"
                })
                    .populate("user", "username xp level points")
                    .populate("task", "points"),
                Task.countDocuments({ challenge: challengeId })
            ]);

            // Store points, XP, and completed tasks per user
            const leaderboardMap = {};

            challenge.participants.forEach((participant) => {
                const idStr = participant._id.toString();
                const userXp = Math.max(0, Number(participant.xp) || 0);
                leaderboardMap[idStr] = {
                    userId: idStr,
                    username: participant.username,
                    points: 0,
                    xp: 0,
                    globalXp: userXp,
                    level: participant.level || Math.floor(userXp / 100) + 1,
                    completedTasks: 0
                };
            });

            submissions.forEach((submission) => {
                if (!submission.user) return;
                const userId = submission.user._id.toString();
                if (!leaderboardMap[userId]) {
                    const userXp = Math.max(0, Number(submission.user.xp) || 0);
                    leaderboardMap[userId] = {
                        userId,
                        username: submission.user.username,
                        points: 0,
                        xp: 0,
                        globalXp: userXp,
                        level: submission.user.level || Math.floor(userXp / 100) + 1,
                        completedTasks: 0
                    };
                }
                const taskPts = Math.max(0, Number(submission.task?.points) || 0);
                // Prefer historical awarded values so later task edits don't skew past earnings
                const awardedPts = submission.rewardsGranted
                    ? Math.max(0, Number(submission.pointsAwarded) || 0)
                    : taskPts;
                const awardedXp = submission.rewardsGranted
                    ? Math.max(0, Number(submission.xpAwarded) || 0)
                    : Math.max(0, Number(submission.xpAwarded) || taskPts);
                leaderboardMap[userId].points += awardedPts;
                leaderboardMap[userId].xp += awardedXp;
                leaderboardMap[userId].completedTasks += 1;
            });

            // Convert object to array and sort by challenge points, then XP, then username
            const leaderboard = Object.values(leaderboardMap)
                .sort(
                    (a, b) =>
                        b.points - a.points ||
                        b.xp - a.xp ||
                        a.username.localeCompare(b.username)
                )
                .map((user, index) => ({
                    rank: index + 1,
                    username: user.username,
                    points: user.points,
                    xp: user.xp,
                    globalXp: user.globalXp,
                    level: user.level,
                    completedTasks: user.completedTasks,
                    isCurrentUser: Boolean(
                        currentUserId && user.userId === currentUserId
                    )
                }));

            const currentUser =
                leaderboard.find((entry) => entry.isCurrentUser) || null;

            res.status(200).json({
                challengeId,
                challengeTitle: challenge.title,
                challengeCategory: challenge.category,
                totalTasks,
                totalParticipants: leaderboard.length,
                leaderboard,
                currentUser
            });
        } catch (error) {
            console.error("Challenge Leaderboard Error:", error);
            res.status(500).json({
                message: "Server error"
            });
        }
    }
);


// Get single challenge
router.get("/:id", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.id)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        const challenge = await Challenge.findById(req.params.id)
            .populate("creator", "username email")
            .populate("participants", "username");

        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        res.status(200).json(challenge);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});



module.exports = router;