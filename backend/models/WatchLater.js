
const mongoose = require("mongoose");

const watchLaterSchema = new mongoose.Schema(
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
        publishedAt: {
            type: Date,
            default: null,
        },
    },
    { timestamps: true }
);

// Prevent the same video being saved twice by one user.
// Different users can save the same video.
watchLaterSchema.index(
    { user: 1, videoId: 1 },
    { unique: true }
);

module.exports = mongoose.model("WatchLater", watchLaterSchema);
