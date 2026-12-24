const express = require("express");
const Video = require("../models/Video");
const Comment = require("../models/Comment");
const authMiddleware = require("../middleware/authMiddleware");
const { escapeRegex } = require("../middleware/security");

const router = express.Router();


// Create a new video
router.post("/", authMiddleware, async (req, res) => {
    try {
        const {
            title,
            description,
            videoUrl,
            thumbnailUrl
        } = req.body;

        const video = new Video({
            title,
            description,
            videoUrl,
            thumbnailUrl,
            creator: req.user.userId
        });

        await video.save();

        res.status(201).json({
            message: "Video created successfully",
            video
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Get all videos
router.get("/", async (req, res) => {
    try {
        const videos = await Video.find()
            .populate("creator", "username email")
            .sort({ createdAt: -1 });

        res.status(200).json(videos);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Search videos
router.get("/search", async (req, res) => {
    try {
        const { q } = req.query;

        if (!q) {
            return res.status(400).json({
                message: "Search query is required"
            });
        }

        const safeQuery = escapeRegex(String(q).trim());

        const videos = await Video.find({
            $or: [
                {
                    title: {
                        $regex: safeQuery,
                        $options: "i"
                    }
                },
                {
                    description: {
                        $regex: safeQuery,
                        $options: "i"
                    }
                }
            ]
        })
        .populate("creator", "username email")
        .sort({ createdAt: -1 });

        res.status(200).json(videos);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Increase video views
router.patch("/:id/view", async (req, res) => {
    try {
        const video = await Video.findByIdAndUpdate(
            req.params.id,
            {
                $inc: { views: 1 }
            },
            {
                new: true
            }
        );

        if (!video) {
            return res.status(404).json({
                message: "Video not found"
            });
        }

        res.status(200).json({
            message: "View count increased",
            views: video.views
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Like / Unlike a video
router.patch("/:id/like", authMiddleware, async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);

        if (!video) {
            return res.status(404).json({
                message: "Video not found"
            });
        }

        const userId = req.user.userId;

        // Check if user already liked the video
        const alreadyLiked = video.likes.includes(userId);

        if (alreadyLiked) {
            // Unlike
            video.likes = video.likes.filter(
                (id) => id.toString() !== userId.toString()
            );

            await video.save();

            return res.status(200).json({
                message: "Video unliked",
                likes: video.likes.length
            });
        }

        // Like
        video.likes.push(userId);

        await video.save();

        res.status(200).json({
            message: "Video liked",
            likes: video.likes.length
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Add comment to a video
router.post("/:id/comments", authMiddleware, async (req, res) => {
    try {
        const { text } = req.body;

        // Check if video exists
        const video = await Video.findById(req.params.id);

        if (!video) {
            return res.status(404).json({
                message: "Video not found"
            });
        }

        // Create comment
        const comment = new Comment({
            text,
            user: req.user.userId,
            video: req.params.id
        });

        await comment.save();

        res.status(201).json({
            message: "Comment added successfully",
            comment
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Get all comments of a video
router.get("/:id/comments", async (req, res) => {
    try {
        const comments = await Comment.find({
            video: req.params.id
        })
            .populate("user", "username")
            .sort({ createdAt: -1 });

        res.status(200).json(comments);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Update video
router.put("/:id", authMiddleware, async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);

        // Check if video exists
        if (!video) {
            return res.status(404).json({
                message: "Video not found"
            });
        }

        // Check if logged-in user owns the video
        if (video.creator.toString() !== req.user.userId.toString()) {
            return res.status(403).json({
                message: "You can only update your own video"
            });
        }

        const {
            title,
            description,
            videoUrl,
            thumbnailUrl
        } = req.body;

        // Update fields
        video.title = title || video.title;
        video.description = description || video.description;
        video.videoUrl = videoUrl || video.videoUrl;
        video.thumbnailUrl = thumbnailUrl || video.thumbnailUrl;

        await video.save();

        res.status(200).json({
            message: "Video updated successfully",
            video
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Delete video
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        const video = await Video.findById(req.params.id);

        // Check if video exists
        if (!video) {
            return res.status(404).json({
                message: "Video not found"
            });
        }

        // Check if logged-in user owns the video
        if (video.creator.toString() !== req.user.userId.toString()) {
            return res.status(403).json({
                message: "You can only delete your own video"
            });
        }

        // Delete video
        await Video.findByIdAndDelete(req.params.id);

        res.status(200).json({
            message: "Video deleted successfully"
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Get single video by ID
router.get("/:id", async (req, res) => {
    try {
        const video = await Video.findById(req.params.id)
            .populate("creator", "username email");

        if (!video) {
            return res.status(404).json({
                message: "Video not found"
            });
        }

        res.status(200).json(video);

    } catch (error) {
        res.status(500).json({
            message: "Server error"
        });
    }
});



module.exports = router;