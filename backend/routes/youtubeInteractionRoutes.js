
const express = require("express");
const jwt = require("jsonwebtoken");
const YouTubeInteraction = require("../models/YouTubeInteraction");
const User = require("../models/User");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// Get likes and comments (public)
router.get("/:videoId", async (req, res) => {
    try {
        const interaction = await YouTubeInteraction.findOne({
            videoId: req.params.videoId,
        });

        let userId = null;
        const token = req.header("Authorization")?.replace("Bearer ", "");

        if (token) {
            try {
                const decoded = jwt.verify(token, process.env.JWT_SECRET);
                userId = decoded.userId || decoded.id || decoded._id;
            } catch {
                // Allow public viewing even if the token is invalid.
            }
        }

        const likes = interaction?.likes || [];
        const comments = interaction?.comments || [];

        res.json({
            likesCount: likes.length,
            likedByMe: userId
                ? likes.some((id) => id.toString() === userId.toString())
                : false,

            // Include isMine so the frontend can show actions
            // only for the logged-in user's own comments.
            comments: [...comments].reverse().map((comment) => ({
                ...comment.toObject(),
                isMine: Boolean(
                    userId &&
                    comment.userId?.toString() === userId.toString()
                ),
            })),
        });
    } catch (error) {
        console.error("Load interactions error:", error);
        res.status(500).json({
            message: "Failed to load interactions.",
        });
    }
});

// Like or unlike a YouTube video
router.post("/:videoId/like", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id || req.user._id;

        if (!userId) {
            return res.status(401).json({
                message: "Invalid user token.",
            });
        }

        let interaction = await YouTubeInteraction.findOne({
            videoId: req.params.videoId,
        });

        if (!interaction) {
            interaction = new YouTubeInteraction({
                videoId: req.params.videoId,
            });
        }

        const alreadyLiked = interaction.likes.some(
            (id) => id.toString() === userId.toString()
        );

        if (alreadyLiked) {
            interaction.likes = interaction.likes.filter(
                (id) => id.toString() !== userId.toString()
            );
        } else {
            interaction.likes.push(userId);
        }

        await interaction.save();

        res.json({
            likesCount: interaction.likes.length,
            likedByMe: !alreadyLiked,
        });
    } catch (error) {
        console.error("Update like error:", error);
        res.status(500).json({
            message: "Failed to update like.",
        });
    }
});

// Add a comment
router.post("/:videoId/comments", authMiddleware, async (req, res) => {
    try {
        const userId = req.user.userId || req.user.id || req.user._id;
        const text = req.body.text?.trim();

        if (!userId) {
            return res.status(401).json({
                message: "Invalid user token.",
            });
        }

        if (!text) {
            return res.status(400).json({
                message: "Comment cannot be empty.",
            });
        }

        if (text.length > 1000) {
            return res.status(400).json({
                message: "Comment must be 1000 characters or fewer.",
            });
        }

        const user = await User.findById(userId).select("username");

        if (!user) {
            return res.status(401).json({
                message: "User not found.",
            });
        }

        const interaction = await YouTubeInteraction.findOneAndUpdate(
            { videoId: req.params.videoId },
            {
                $setOnInsert: { videoId: req.params.videoId },
                $push: {
                    comments: {
                        userId: user._id,
                        username: user.username,
                        text,
                    },
                },
            },
            {
                new: true,
                upsert: true,
                runValidators: true,
            }
        );

        const newComment =
            interaction.comments[interaction.comments.length - 1];

        res.status(201).json({
            message: "Comment added successfully.",
            comment: {
                ...newComment.toObject(),
                isMine: true,
            },
        });
    } catch (error) {
        console.error("Add comment error:", error);
        res.status(500).json({
            message: "Failed to add comment.",
        });
    }
});

// Edit a comment — only its author can edit it
router.put(
    "/:videoId/comments/:commentId",
    authMiddleware,
    async (req, res) => {
        try {
            const userId = req.user.userId || req.user.id || req.user._id;
            const text = req.body.text?.trim();

            if (!userId) {
                return res.status(401).json({
                    message: "Invalid user token.",
                });
            }

            if (!text) {
                return res.status(400).json({
                    message: "Comment cannot be empty.",
                });
            }

            if (text.length > 1000) {
                return res.status(400).json({
                    message: "Comment must be 1000 characters or fewer.",
                });
            }

            const interaction = await YouTubeInteraction.findOne({
                videoId: req.params.videoId,
            });

            if (!interaction) {
                return res.status(404).json({
                    message: "Video interactions not found.",
                });
            }

            const comment = interaction.comments.id(req.params.commentId);

            if (!comment) {
                return res.status(404).json({
                    message: "Comment not found.",
                });
            }

            // Enforce ownership on the backend.
            if (comment.userId.toString() !== userId.toString()) {
                return res.status(403).json({
                    message: "You can only edit your own comments.",
                });
            }

            comment.text = text;
            await interaction.save();

            res.json({
                message: "Comment updated successfully.",
                comment: {
                    ...comment.toObject(),
                    isMine: true,
                },
            });
        } catch (error) {
            console.error("Edit comment error:", error);
            res.status(500).json({
                message: "Failed to update comment.",
            });
        }
    }
);

// Delete a comment — only its author can delete it
router.delete(
    "/:videoId/comments/:commentId",
    authMiddleware,
    async (req, res) => {
        try {
            const userId = req.user.userId || req.user.id || req.user._id;

            if (!userId) {
                return res.status(401).json({
                    message: "Invalid user token.",
                });
            }

            const interaction = await YouTubeInteraction.findOne({
                videoId: req.params.videoId,
            });

            if (!interaction) {
                return res.status(404).json({
                    message: "Video interactions not found.",
                });
            }

            const comment = interaction.comments.id(req.params.commentId);

            if (!comment) {
                return res.status(404).json({
                    message: "Comment not found.",
                });
            }

            // Enforce ownership on the backend.
            if (comment.userId.toString() !== userId.toString()) {
                return res.status(403).json({
                    message: "You can only delete your own comments.",
                });
            }

            comment.deleteOne();
            await interaction.save();

            res.json({
                message: "Comment deleted successfully.",
                commentId: req.params.commentId,
            });
        } catch (error) {
            console.error("Delete comment error:", error);
            res.status(500).json({
                message: "Failed to delete comment.",
            });
        }
    }
);

module.exports = router;
