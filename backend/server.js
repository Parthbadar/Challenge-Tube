const dns = require("dns");

if (process.env.NODE_ENV !== "production") {
    dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const { securityHeaders, createRateLimiter } = require("./middleware/security");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const videoRoutes = require("./routes/videoRoutes");
const youtubeRoutes = require("./routes/youtubeRoutes");
const commentRoutes = require("./routes/commentRoutes");
const challengeRoutes = require("./routes/challengeRoutes");
const taskRoutes = require("./routes/taskRoutes");
const submissionRoutes = require("./routes/submissionRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const discussionRoutes = require("./routes/discussionRoutes");
const youtubeInteractionRoutes = require("./routes/youtubeInteractionRoutes");
const streakRoutes = require("./routes/streakRoutes");
const watchHistoryRoutes = require("./routes/watchHistoryRoutes");
const watchLaterRoutes = require("./routes/watchLaterRoutes");
const certificateRoutes = require("./routes/certificateRoutes");

if (!process.env.JWT_SECRET) {
    console.warn("⚠️  WARNING: JWT_SECRET is not set in environment variables.");
}

const app = express();

// Security headers & trust proxy for deployment platforms (Render/Railway/etc.)
app.set("trust proxy", 1);
app.use(securityHeaders);

// Configurable CORS origin (comma-separated list supported; trailing slashes stripped)
const allowedOrigins = process.env.CORS_ORIGIN
    ? process.env.CORS_ORIGIN.split(",")
          .map((o) => o.trim().replace(/\/+$/, ""))
          .filter(Boolean)
    : null;

app.use(
    cors({
        origin: (origin, callback) => {
            const normalizedOrigin = origin ? origin.replace(/\/+$/, "") : origin;
            if (!allowedOrigins || !normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
                return callback(null, true);
            }
            return callback(new Error("Origin not allowed by CORS"));
        },
        credentials: true
    })
);

app.use(express.json({ limit: "1mb" }));

// Rate limit authentication endpoints against brute force
const authLimiter = createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: 40,
    message: "Too many authentication attempts. Please wait 15 minutes."
});

app.use("/api/auth", authLimiter, authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/youtube", youtubeRoutes);
app.use("/api/comments", commentRoutes);
app.use("/api/challenges", challengeRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/submissions", submissionRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/discussions", discussionRoutes);
app.use("/api/youtube-interactions", youtubeInteractionRoutes);
app.use("/api/streaks", streakRoutes);
app.use("/api/watch-history", watchHistoryRoutes);
app.use("/api/watch-later", watchLaterRoutes);
app.use("/api/certificates", certificateRoutes);

// Health check endpoint for deployment monitoring
app.get("/api/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        database:
            mongoose.connection.readyState === 1 ? "connected" : "disconnected",
        timestamp: new Date().toISOString()
    });
});

app.get("/", (req, res) => {
    res.send("ChallengeTube Backend Running");
});

// 404 handler for unknown API routes
app.use((req, res) => {
    res.status(404).json({
        message: "API route not found"
    });
});

// Global error handler
app.use((err, req, res, next) => {
    console.error("Unhandled Server Error:", err.message);
    if (err.message === "Origin not allowed by CORS") {
        return res.status(403).json({ message: err.message });
    }
    res.status(err.status || 500).json({
        message:
            process.env.NODE_ENV === "production"
                ? "Internal server error"
                : err.message || "Internal server error"
    });
});

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log("✅ MongoDB Connected");
    })
    .catch((err) => {
        console.error("❌ MongoDB Connection Error:", err.message);
    });

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`🚀 Server running on port ${PORT}`);
});
