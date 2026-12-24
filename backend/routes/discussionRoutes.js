const express = require("express");
const mongoose = require("mongoose");
const Discussion = require("../models/Discussion");
const Challenge = require("../models/Challenge");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// ==========================================
// CREATE A DISCUSSION MESSAGE
// ==========================================

router.post(
"/",
authMiddleware,
async (req, res) => {
try {


        const { challengeId, message } = req.body;

        if (!mongoose.isValidObjectId(challengeId)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        // Check if message is empty
        if (!message || !message.trim()) {
            return res.status(400).json({
                message: "Discussion message is required"
            });
        }

        const challengeExists = await Challenge.exists({ _id: challengeId });
        if (!challengeExists) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        // Create discussion
        const discussion = new Discussion({
            user: req.user.userId,
            challenge: challengeId,
            message: message.trim()
        });


        await discussion.save();


        res.status(201).json({
            message: "Discussion posted successfully",
            discussion
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Server error"
        });

    }
}
);

// ==========================================
// GET ALL DISCUSSIONS FOR A CHALLENGE
// ==========================================

router.get(
    "/:challengeId",
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.challengeId)) {
                return res.status(400).json({
                    message: "Invalid challenge ID"
                });
            }

            const discussions = await Discussion.find({
                challenge: req.params.challengeId
            })
                .populate("user", "username email")
                .sort({ createdAt: -1 });


            res.status(200).json(discussions);

        } catch (error) {

            console.log(error);

            res.status(500).json({
                message: "Server error"
            });

        }
    }
);

// ==========================================
// EDIT DISCUSSION
// USER CAN EDIT ONLY THEIR OWN DISCUSSION
// ==========================================

router.put(
    "/:discussionId",
    authMiddleware,
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.discussionId)) {
                return res.status(400).json({
                    message: "Invalid discussion ID"
                });
            }

            const { message } = req.body;

            // Validate message
            if (!message || !message.trim()) {
                return res.status(400).json({
                    message: "Discussion message is required"
                });
            }

            // Find discussion
            const discussion = await Discussion.findById(
                req.params.discussionId
            );

            // Check discussion exists
            if (!discussion) {
                return res.status(404).json({
                    message: "Discussion not found"
                });
            }

            // Check discussion owner
            if (
                discussion.user.toString() !==
                req.user.userId.toString()
            ) {
                return res.status(403).json({
                    message:
                        "You can only edit your own discussion"
                });
            }

            // Update message
            discussion.message = message.trim();

            await discussion.save();

            res.status(200).json({
                message: "Discussion updated successfully",
                discussion
            });

        } catch (error) {

            console.log(error);

            res.status(500).json({
                message: "Server error"
            });

        }
    }
);

// ==========================================
// DELETE DISCUSSION
// USER CAN DELETE ONLY THEIR OWN DISCUSSION
// ==========================================

router.delete(
    "/:discussionId",
    authMiddleware,
    async (req, res) => {
        try {
            if (!mongoose.isValidObjectId(req.params.discussionId)) {
                return res.status(400).json({
                    message: "Invalid discussion ID"
                });
            }

            // Find discussion
            const discussion = await Discussion.findById(
                req.params.discussionId
            );

            // Check discussion exists
            if (!discussion) {
                return res.status(404).json({
                    message: "Discussion not found"
                });
            }

            // Check discussion owner
            if (
                discussion.user.toString() !==
                req.user.userId.toString()
            ) {
                return res.status(403).json({
                    message:
                        "You can only delete your own discussion"
                });
            }

            // Delete discussion
            await discussion.deleteOne();

            res.status(200).json({
                message: "Discussion deleted successfully"
            });

        } catch (error) {

            console.log(error);

            res.status(500).json({
                message: "Server error"
            });

        }
    }
);

module.exports = router;
