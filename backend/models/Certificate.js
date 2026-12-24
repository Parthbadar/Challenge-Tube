const mongoose = require("mongoose");

const certificateSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        challenge: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Challenge",
            required: true
        },

        username: {
            type: String,
            required: true
        },

        challengeTitle: {
            type: String,
            required: true
        },

        challengeCategory: {
            type: String,
            default: "General"
        },

        challengeDifficulty: {
            type: String,
            default: "Beginner"
        },

        challengeDuration: {
            type: Number,
            default: 0
        },

        totalTasks: {
            type: Number,
            default: 0
        },

        totalPoints: {
            type: Number,
            default: 0
        },

        certificateCode: {
            type: String,
            required: true,
            unique: true
        },

        completedAt: {
            type: Date,
            default: Date.now
        }
    },
    {
        timestamps: true
    }
);

// Guarantee at most one certificate per user per challenge
certificateSchema.index(
    { user: 1, challenge: 1 },
    { unique: true }
);

module.exports = mongoose.model("Certificate", certificateSchema);
