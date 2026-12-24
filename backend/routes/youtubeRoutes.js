
const express = require("express");

const router = express.Router();

// Search YouTube videos
router.get("/search", async (req, res) => {
    try {
        const q = req.query.q;

        if (!q || !q.trim()) {
            return res.status(400).json({
                message: "Please enter a search query"
            });
        }

        if (!process.env.YOUTUBE_API_KEY) {
            return res.status(500).json({
                message: "YouTube API key is missing from backend .env"
            });
        }

        const params = new URLSearchParams({
            part: "snippet",
            q: q.trim(),
            type: "video",
            maxResults: "12",
            key: process.env.YOUTUBE_API_KEY
        });

        const response = await fetch(
            `https://www.googleapis.com/youtube/v3/search?${params}`
        );

        const data = await response.json();

        if (!response.ok) {
            console.error("YouTube API error:", data.error?.message);

            return res.status(response.status).json({
                message:
                    data.error?.message ||
                    "Failed to search YouTube videos"
            });
        }

        const videos = (data.items || []).map((item) => ({
            videoId: item.id.videoId,
            title: item.snippet.title,
            description: item.snippet.description,
            thumbnail:
                item.snippet.thumbnails.high?.url ||
                item.snippet.thumbnails.medium?.url ||
                item.snippet.thumbnails.default?.url,
            channelTitle: item.snippet.channelTitle,
            publishedAt: item.snippet.publishedAt
        }));

        res.status(200).json(videos);
    } catch (error) {
        console.error("YouTube search error:", error.message);

        res.status(500).json({
            message: "Unable to search YouTube right now"
        });
    }
});

module.exports = router;
