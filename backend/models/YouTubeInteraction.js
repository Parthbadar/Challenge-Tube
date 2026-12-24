
const mongoose = require("mongoose");

const commentSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        username: {
            type: String,
            required: true
        },
        text: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        }
    },
    { timestamps: true }
);

const youtubeInteractionSchema = new mongoose.Schema(
    {
        videoId: {
            type: String,
            required: true,
            unique: true
        },
        likes: [
            {
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }
        ],
        comments: [commentSchema]
    },
    { timestamps: true }
);

module.exports = mongoose.model(
    "YouTubeInteraction",
    youtubeInteractionSchema
);
