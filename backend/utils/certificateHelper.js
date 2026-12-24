const crypto = require("crypto");
const Certificate = require("../models/Certificate");
const Challenge = require("../models/Challenge");
const Task = require("../models/Task");
const Submission = require("../models/Submission");
const User = require("../models/User");
const Notification = require("../models/Notification");

function generateCertificateCode() {
    const year = new Date().getUTCFullYear();
    const randomPart = crypto.randomBytes(4).toString("hex").toUpperCase();
    return `CT-${year}-${randomPart}`;
}

/**
 * Checks if a user has completed all tasks in a challenge (approved submissions >= totalTasks > 0).
 * If completed, creates a Certificate idempotently and sends a notification.
 * Returns { eligible, certificate, created, completedTasks, totalTasks }.
 */
async function ensureCertificateForUser(userId, challengeId) {
    const [challenge, totalTasks, approvedSubmissions] = await Promise.all([
        Challenge.findById(challengeId).select(
            "title category difficulty duration points"
        ),
        Task.countDocuments({ challenge: challengeId }),
        Submission.find({
            user: userId,
            challenge: challengeId,
            status: "approved"
        })
            .select("task updatedAt")
            .populate("task", "points")
            .lean()
    ]);

    if (!challenge) {
        return {
            eligible: false,
            certificate: null,
            created: false,
            completedTasks: 0,
            totalTasks: 0
        };
    }

    // Count distinct approved tasks to avoid inflated counts from duplicates
    const uniqueApprovedTasks = new Map();
    let latestApprovedDate = null;

    for (const sub of approvedSubmissions) {
        const taskKey = (sub.task?._id || sub.task)?.toString();
        if (taskKey && !uniqueApprovedTasks.has(taskKey)) {
            uniqueApprovedTasks.set(taskKey, Number(sub.task?.points) || 0);
        }
        const dt = sub.updatedAt ? new Date(sub.updatedAt) : new Date();
        if (!latestApprovedDate || dt > latestApprovedDate) {
            latestApprovedDate = dt;
        }
    }

    const completedTasks = uniqueApprovedTasks.size;

    if (totalTasks === 0 || completedTasks < totalTasks) {
        return {
            eligible: false,
            certificate: null,
            created: false,
            completedTasks,
            totalTasks
        };
    }

    const existing = await Certificate.findOne({
        user: userId,
        challenge: challengeId
    });

    if (existing) {
        return {
            eligible: true,
            certificate: existing,
            created: false,
            completedTasks,
            totalTasks
        };
    }

    const user = await User.findById(userId).select("username");
    if (!user) {
        return {
            eligible: false,
            certificate: null,
            created: false,
            completedTasks,
            totalTasks
        };
    }

    const earnedTaskPoints = [...uniqueApprovedTasks.values()].reduce(
        (sum, pts) => sum + pts,
        0
    );

    const certificateCode = generateCertificateCode();

    try {
        const certificate = await Certificate.create({
            user: userId,
            challenge: challengeId,
            username: user.username,
            challengeTitle: challenge.title,
            challengeCategory: challenge.category || "General",
            challengeDifficulty: challenge.difficulty || "Beginner",
            challengeDuration: Number(challenge.duration) || 0,
            totalTasks,
            totalPoints: earnedTaskPoints || Number(challenge.points) || 0,
            certificateCode,
            completedAt: latestApprovedDate || new Date()
        });

        // Notify user about their new certificate (non-blocking if duplicate)
        await Notification.create({
            user: userId,
            type: "certificate",
            badgeId: `cert-${challengeId}`,
            message: `🎓 Certificate unlocked! You completed "${challenge.title}" and earned certificate ${certificateCode}.`
        }).catch(() => {});

        return {
            eligible: true,
            certificate,
            created: true,
            completedTasks,
            totalTasks
        };
    } catch (error) {
        // Handle concurrent duplicate creation gracefully
        if (error.code === 11000) {
            const cert = await Certificate.findOne({
                user: userId,
                challenge: challengeId
            });
            return {
                eligible: true,
                certificate: cert,
                created: false,
                completedTasks,
                totalTasks
            };
        }
        throw error;
    }
}

/**
 * Syncs certificates for all challenges where the user has at least one approved submission.
 * Useful so existing users who completed challenges before this feature get certificates automatically.
 */
async function syncCertificatesForUser(userId) {
    const challengeIds = await Submission.distinct("challenge", {
        user: userId,
        status: "approved"
    });

    for (const chId of challengeIds) {
        await ensureCertificateForUser(userId, chId);
    }

    return Certificate.find({ user: userId })
        .sort({ completedAt: -1 })
        .lean();
}

module.exports = {
    ensureCertificateForUser,
    syncCertificatesForUser,
    generateCertificateCode
};
