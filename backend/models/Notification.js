
const mongoose = require("mongoose");

const notificationSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        message: {
            type: String,
            required: true
        },

        type: {
            type: String,
            enum: ["approved", "rejected", "info", "badge", "certificate"],
            default: "info"
        },

        // Identifies which badge was unlocked
        badgeId: {
            type: String,
            default: null
        },

        isRead: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true
    }
);

// Prevent duplicate notifications for the same badge and user
notificationSchema.index(
    { user: 1, badgeId: 1 },
    {
        unique: true,
        partialFilterExpression: {
            type: "badge",
            badgeId: { $type: "string" }
        }
    }
);

module.exports = mongoose.model(
    "Notification",
    notificationSchema
);
