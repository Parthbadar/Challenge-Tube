
const mongoose = require("mongoose");

const watchHistorySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true,
        },
        videoId: {
            type: String,
            required: true,
            trim: true,
        },
        title: {
            type: String,
            default: "Untitled video",
        },
        thumbnail: {
            type: String,
            default: "",
        },
        channelTitle: {
            type: String,
            default: "",
        },
        watchedAt: {
            type: Date,
            default: Date.now,
            required: true,
        },
    },
    { timestamps: true }
);

watchHistorySchema.index({ user: 1, watchedAt: -1 });

module.exports = mongoose.model(
    "WatchHistory",
    watchHistorySchema
);
