const express = require("express");
const mongoose = require("mongoose");
const Submission = require("../models/Submission");
const Challenge = require("../models/Challenge");
const User = require("../models/User");
const Notification = require("../models/Notification");
const authMiddleware = require("../middleware/authMiddleware");
const CodingActivity = require("../models/CodingActivity");
const { ensureCertificateForUser } = require("../utils/certificateHelper");

const router = express.Router();

// ==========================================
// BADGE DEFINITIONS
// ==========================================

const badgeDefinitions = [
    {
        id: "beginner",
        name: "Beginner",
        requirement: 1,
        type: "tasks",
        icon: "🥉"
    },
    {
        id: "consistent-learner",
        name: "Consistent Learner",
        requirement: 5,
        type: "tasks",
        icon: "🥈"
    },
    {
        id: "challenge-master",
        name: "Challenge Master",
        requirement: 10,
        type: "tasks",
        icon: "🥇"
    },
    {
        id: "rising-learner",
        name: "Rising Learner",
        requirement: 100,
        type: "xp",
        icon: "🌟"
    },
    {
        id: "xp-champion",
        name: "XP Champion",
        requirement: 500,
        type: "xp",
        icon: "🏆"
    },
    {
        id: "xp-master",
        name: "XP Master",
        requirement: 1000,
        type: "xp",
        icon: "👑"
    }
];

// ==========================================
// CHECK AND CREATE BADGE NOTIFICATIONS
// ==========================================

const checkBadgeUnlocks = async (userId, user, completedTasks) => {
    const totalXP = Math.max(0, Number(user.xp) || 0);

    for (const badge of badgeDefinitions) {
        const currentProgress =
            badge.type === "xp" ? totalXP : completedTasks;

        if (currentProgress >= badge.requirement) {
            try {
                await Notification.updateOne(
                    {
                        user: userId,
                        type: "badge",
                        badgeId: badge.id
                    },
                    {
                        $setOnInsert: {
                            user: userId,
                            type: "badge",
                            badgeId: badge.id,
                            message: `🎉 Congratulations! You unlocked the ${badge.name} badge ${badge.icon}!`
                        }
                    },
                    {
                        upsert: true,
                        setDefaultsOnInsert: true
                    }
                );
            } catch (error) {
                if (error.code !== 11000) {
                    throw error;
                }
            }
        }
    }
};

// ==========================================
// GET ALL SUBMISSIONS FOR A CHALLENGE
// CREATOR ONLY
// ==========================================

router.get(
    "/challenge/:challengeId/all",
    authMiddleware,
    async (req, res) => {
        try {
            const { challengeId } = req.params;

            if (!mongoose.isValidObjectId(challengeId)) {
                return res.status(400).json({
                    message: "Invalid challenge ID"
                });
            }

            const challenge = await Challenge.findById(challengeId).select(
                "creator title"
            );

            if (!challenge) {
                return res.status(404).json({
                    message: "Challenge not found"
                });
            }

            if (
                challenge.creator.toString() !==
                req.user.userId.toString()
            ) {
                return res.status(403).json({
                    message: "Only the challenge creator can view all submissions"
                });
            }

            const submissions = await Submission.find({
                challenge: challengeId
            })
                .populate("user", "username email")
                .populate("task", "title day points")
                .sort({ createdAt: -1 })
                .lean();

            const reviewerId = req.user.userId.toString();

            const enriched = submissions.map((sub) => {
                const ownerId = (sub.user?._id || sub.user)?.toString();
                const isOwnSubmission = ownerId === reviewerId;
                const isPending = sub.status === "submitted";

                return {
                    ...sub,
                    isOwnSubmission,
                    canReview: isPending && !isOwnSubmission && !sub.rewardsGranted
                };
            });

            res.status(200).json(enriched);
        } catch (error) {
            console.error("Load all submissions error:", error);
            res.status(500).json({
                message: "Server error"
            });
        }
    }
);

// ==========================================
// GET LOGGED-IN USER'S SUBMISSIONS
// ==========================================

router.get(
    "/challenge/:challengeId",
    authMiddleware,
    async (req, res) => {
        try {
            const { challengeId } = req.params;

            if (!mongoose.isValidObjectId(challengeId)) {
                return res.status(400).json({
                    message: "Invalid challenge ID"
                });
            }

            const submissions = await Submission.find({
                user: req.user.userId,
                challenge: challengeId
            })
                .populate("task", "title day points")
                .sort({ createdAt: -1 });

            res.status(200).json(submissions);
        } catch (error) {
            console.error("Load user submissions error:", error);
            res.status(500).json({
                message: "Server error"
            });
        }
    }
);

// ==========================================
// APPROVE OR REJECT SUBMISSION
// SECURITY & PERMISSIONS:
// 1. Only the challenge creator can approve or reject.
// 2. Creators cannot approve or reject their own submissions.
// 3. Only pending ("submitted") submissions can be reviewed.
// 4. Atomic claim prevents duplicate points/XP/rewards under race conditions.
// ==========================================

router.put(
    "/:submissionId/status",
    authMiddleware,
    async (req, res) => {
        try {
            const { submissionId } = req.params;
            const { status } = req.body;

            if (!mongoose.isValidObjectId(submissionId)) {
                return res.status(400).json({
                    message: "Invalid submission ID"
                });
            }

            if (status !== "approved" && status !== "rejected") {
                return res.status(400).json({
                    message: "Status must be approved or rejected"
                });
            }

            const reviewerId = req.user.userId.toString();

            const submission = await Submission.findById(submissionId).populate(
                "task"
            );

            if (!submission) {
                return res.status(404).json({
                    message: "Submission not found"
                });
            }

            const challenge = await Challenge.findById(
                submission.challenge
            ).select("creator title");

            if (!challenge) {
                return res.status(404).json({
                    message: "Challenge not found"
                });
            }

            // RULE 1: Only the challenge creator can approve or reject
            if (challenge.creator.toString() !== reviewerId) {
                return res.status(403).json({
                    message: "Only the challenge creator can review submissions"
                });
            }

            // RULE 2: Prevent creators from approving or rejecting their own submissions
            if (submission.user.toString() === reviewerId) {
                return res.status(403).json({
                    message:
                        "Creators cannot approve or reject their own submissions"
                });
            }

            // RULE 3: Allow only pending ("submitted") submissions to be reviewed
            if (submission.status !== "submitted") {
                return res.status(400).json({
                    message: `Only pending submissions can be reviewed. This submission is already ${submission.status}.`
                });
            }

            // Additional guard against already-granted rewards on legacy records
            if (submission.rewardsGranted || submission.xpAwarded > 0 || submission.pointsAwarded > 0) {
                return res.status(409).json({
                    message: "Rewards have already been granted for this submission"
                });
            }

            const taskPoints = Math.max(
                0,
                Number(submission.task?.points) || 0
            );

            // Prevent duplicate rewards for the same user + task across multiple approved records
            if (status === "approved") {
                const alreadyApprovedForTask = await Submission.findOne({
                    _id: { $ne: submission._id },
                    user: submission.user,
                    task: submission.task?._id || submission.task,
                    status: "approved"
                }).select("_id");

                if (alreadyApprovedForTask) {
                    return res.status(409).json({
                        message:
                            "This user already has an approved submission and reward for this task"
                    });
                }
            }

            const now = new Date();
            const taskTitle = submission.task?.title || "your task";

            let claimedSubmission = null;
            let xpReward = 0;
            let newLevel = null;
            let updatedUser = null;

            const isTransactionUnsupported = (err) => {
                const msg = String(err?.message || "");
                return (
                    err?.code === 20 ||
                    msg.includes("Transaction numbers are only allowed on a replica set") ||
                    msg.includes("Transactions are not supported")
                );
            };

            const applyReviewChanges = async (session = null) => {
                const opts = session ? { new: true, session } : { new: true };

                // Atomically transition from "submitted" -> target status
                const claimed = await Submission.findOneAndUpdate(
                    {
                        _id: submission._id,
                        status: "submitted",
                        rewardsGranted: { $ne: true }
                    },
                    {
                        $set: {
                            status,
                            reviewedBy: req.user.userId,
                            reviewedAt: now,
                            ...(status === "approved"
                                ? {
                                      rewardsGranted: true,
                                      xpAwarded: taskPoints,
                                      pointsAwarded: taskPoints
                                  }
                                : {})
                        }
                    },
                    opts
                );

                if (!claimed) {
                    const conflictErr = new Error(
                        "This submission has already been reviewed or rewarded"
                    );
                    conflictErr.httpStatus = 409;
                    throw conflictErr;
                }

                // Preserve already-populated task metadata without issuing an un-sessioned read inside the transaction
                claimed.task = submission.task;

                let localUser = null;
                let localLevel = null;
                let localXp = 0;

                if (status === "approved") {
                    localXp = taskPoints;

                    localUser = await User.findByIdAndUpdate(
                        submission.user,
                        {
                            $inc: {
                                points: taskPoints,
                                xp: localXp
                            }
                        },
                        opts
                    );

                    if (!localUser) {
                        if (!session) {
                            await Submission.findByIdAndUpdate(claimed._id, {
                                $set: {
                                    status: "submitted",
                                    rewardsGranted: false,
                                    xpAwarded: 0,
                                    pointsAwarded: 0,
                                    reviewedBy: null,
                                    reviewedAt: null
                                }
                            });
                        }
                        const notFoundErr = new Error("User not found");
                        notFoundErr.httpStatus = 404;
                        throw notFoundErr;
                    }

                    localLevel = Math.floor((localUser.xp || 0) / 100) + 1;
                    if (localUser.level !== localLevel) {
                        await User.findByIdAndUpdate(
                            localUser._id,
                            { $set: { level: localLevel } },
                            session ? { session } : {}
                        );
                        localUser.level = localLevel;
                    }

                    const dateKey = now.toISOString().slice(0, 10);

                    await CodingActivity.findOneAndUpdate(
                        {
                            user: submission.user,
                            dateKey
                        },
                        {
                            $inc: {
                                approvedSubmissions: 1
                            }
                        },
                        {
                            upsert: true,
                            new: true,
                            setDefaultsOnInsert: true,
                            ...(session ? { session } : {})
                        }
                    );
                }

                const notificationMessage =
                    status === "approved"
                        ? `🎉 Your submission for "${taskTitle}" was approved! You earned ${taskPoints} points and ${localXp} XP. Your current level is ${localLevel}.`
                        : `❌ Your submission for "${taskTitle}" was rejected. Please review the feedback and try again.`;

                await Notification.create(
                    [
                        {
                            user: submission.user,
                            message: notificationMessage,
                            type: status
                        }
                    ],
                    session ? { session } : {}
                );

                return {
                    claimed,
                    localUser,
                    localLevel,
                    localXp
                };
            };

            // Use a MongoDB transaction when supported (Atlas / replica set) so
            // approval, XP/points/level updates, activity tracking, and notification
            // commit or roll back together even on a crash mid-request.
            let txResult = null;
            const session = await mongoose.startSession();
            try {
                await session.withTransaction(async () => {
                    txResult = await applyReviewChanges(session);
                });
            } catch (txError) {
                if (isTransactionUnsupported(txError)) {
                    txResult = await applyReviewChanges(null);
                } else if (txError.httpStatus) {
                    return res.status(txError.httpStatus).json({
                        message: txError.message
                    });
                } else {
                    throw txError;
                }
            } finally {
                await session.endSession();
            }

            claimedSubmission = txResult.claimed;
            updatedUser = txResult.localUser;
            newLevel = txResult.localLevel;
            xpReward = txResult.localXp;

            // ==========================================
            // CHECK BADGE UNLOCKS & CERTIFICATES
            // ==========================================

            let certificateResult = null;

            if (status === "approved") {
                const completedTasks = await Submission.countDocuments({
                    user: submission.user,
                    status: "approved"
                });

                await checkBadgeUnlocks(
                    submission.user,
                    updatedUser,
                    completedTasks
                );

                certificateResult = await ensureCertificateForUser(
                    submission.user,
                    submission.challenge
                );
            }

            return res.status(200).json({
                message: `Submission ${status} successfully`,
                submission: claimedSubmission,
                certificateGenerated: Boolean(certificateResult?.created),
                certificate: certificateResult?.certificate || null,
                rewards:
                    status === "approved"
                        ? {
                              points: taskPoints,
                              xp: xpReward,
                              level: newLevel,
                              xpToNextLevel:
                                  100 - ((updatedUser.xp || 0) % 100)
                          }
                        : null
            });
        } catch (error) {
            console.error("Submission review error:", error);

            return res.status(500).json({
                message: "Server error"
            });
        }
    }
);

module.exports = router;
