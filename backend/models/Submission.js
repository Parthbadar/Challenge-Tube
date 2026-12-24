const mongoose = require("mongoose");

const submissionSchema = new mongoose.Schema(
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

        task: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Task",
            required: true
        },

        solutionUrl: {
            type: String,
            required: true
        },

        status: {
            type: String,
            enum: ["submitted", "approved", "rejected"],
            default: "submitted"
        },

        // Tracks whether XP & points rewards have already been awarded
        xpAwarded: {
            type: Number,
            default: 0,
            min: 0
        },

        pointsAwarded: {
            type: Number,
            default: 0,
            min: 0
        },

        rewardsGranted: {
            type: Boolean,
            default: false
        },

        reviewedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },

        reviewedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate submissions for the same user and task
submissionSchema.index(
    { user: 1, task: 1 },
    { unique: true }
);

module.exports = mongoose.model("Submission", submissionSchema);
