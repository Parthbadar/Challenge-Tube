
const express = require("express");
const WatchHistory = require("../models/WatchHistory");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

// POST /api/watch-history
// Save a video opened by the logged-in user.
router.post("/", authMiddleware, async (req, res) => {
    try {
        const {
            videoId,
            title,
            thumbnail,
            channelTitle,
        } = req.body;

        if (
            typeof videoId !== "string" ||
            !videoId.trim() ||
            videoId.length > 100
        ) {
            return res.status(400).json({
                message: "A valid video ID is required",
            });
        }

        const history = await WatchHistory.create({
            user: req.user.userId,
            videoId: videoId.trim(),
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
            watchedAt: new Date(),
        });

        res.status(201).json({
            message: "Watch history saved",
            history,
        });
    } catch (error) {
        console.error("Save watch history error:", error);
        res.status(500).json({
            message: "Failed to save watch history",
        });
    }
});

// GET /api/watch-history
// Return only the logged-in user's history.
router.get("/", authMiddleware, async (req, res) => {
    try {
        const history = await WatchHistory.find({
            user: req.user.userId,
        })
            .sort({ watchedAt: -1 })
            .limit(200)
            .lean();

        res.json({ history });
    } catch (error) {
        console.error("Get watch history error:", error);
        res.status(500).json({
            message: "Failed to load watch history",
        });
    }
});

// DELETE /api/watch-history/:id
// Delete one history entry belonging to the logged-in user.
router.delete("/:id", authMiddleware, async (req, res) => {
    try {
        if (!/^[a-f\d]{24}$/i.test(req.params.id)) {
            return res.status(400).json({
                message: "Invalid history ID",
            });
        }

        const deleted = await WatchHistory.findOneAndDelete({
            _id: req.params.id,
            user: req.user.userId,
        });

        if (!deleted) {
            return res.status(404).json({
                message: "History entry not found",
            });
        }

        res.json({ message: "History entry deleted" });
    } catch (error) {
        console.error("Delete watch history error:", error);
        res.status(500).json({
            message: "Failed to delete history entry",
        });
    }
});

module.exports = router;
