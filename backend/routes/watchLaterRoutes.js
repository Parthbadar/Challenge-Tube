
const express = require("express");
const mongoose = require("mongoose");
const WatchLater = require("../models/WatchLater");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// GET /api/watch-later
// Get the logged-in user's saved videos
router.get("/", authMiddleware, async (req, res) => {
    try {
        const videos = await WatchLater.find({
            user: req.user.userId,
        })
            .sort({ createdAt: -1 })
            .lean();

        return res.json({ videos });
    } catch (error) {
        console.error("Get Watch Later error:", error);
        return res.status(500).json({
            message: "Failed to load Watch Later videos",
        });
    }
});

// POST /api/watch-later
// Save a video
router.post("/", authMiddleware, async (req, res) => {
    try {
        const {
            videoId,
            title,
            thumbnail,
            channelTitle,
            publishedAt,
        } = req.body;

        if (
            typeof videoId !== "string" ||
            !videoId.trim() ||
            videoId.trim().length > 100
        ) {
            return res.status(400).json({
                message: "A valid video ID is required",
            });
        }

        const cleanVideoId = videoId.trim();

        const existingVideo = await WatchLater.findOne({
            user: req.user.userId,
            videoId: cleanVideoId,
        });

        if (existingVideo) {
            return res.status(200).json({
                message: "Video is already in Watch Later",
                video: existingVideo,
            });
        }

        const video = await WatchLater.create({
            user: req.user.userId,
            videoId: cleanVideoId,
            title:
                typeof title === "string"
                    ? title.slice(0, 500)
                    : "Untitled video",
            thumbnail:
                typeof thumbnail === "string"
                    ? thumbnail.slice(0, 2000)
                    : "",
            channelTitle:
                typeof channelTitle === "string"
                    ? channelTitle.slice(0, 200)
                    : "",
            publishedAt:
                typeof publishedAt === "string" &&
                !Number.isNaN(Date.parse(publishedAt))
                    ? new Date(publishedAt)
                    : null,
        });

        return res.status(201).json({
            message: "Video added to Watch Later",
            video,
        });
    } catch (error) {
        // Handle duplicate saves safely if two requests arrive together.
        if (error.code === 11000) {
            return res.status(200).json({
                message: "Video is already in Watch Later",
            });
        }

        console.error("Save Watch Later error:", error);
        return res.status(500).json({
            message: "Failed to save video",
        });
    }
});

// DELETE /api/watch-later/:videoId
// Remove a saved video belonging to the logged-in user
router.delete("/:videoId", authMiddleware, async (req, res) => {
    try {
        const { videoId } = req.params;

        if (!videoId || videoId.length > 100) {
            return res.status(400).json({
                message: "Invalid video ID",
            });
        }

        const deletedVideo = await WatchLater.findOneAndDelete({
            user: req.user.userId,
            videoId,
        });

        if (!deletedVideo) {
            return res.status(404).json({
                message: "Saved video not found",
            });
        }

        return res.json({
            message: "Video removed from Watch Later",
        });
    } catch (error) {
        console.error("Delete Watch Later error:", error);
        return res.status(500).json({
            message: "Failed to remove video",
        });
    }
});

module.exports = router;
