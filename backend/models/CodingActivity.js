
const mongoose = require("mongoose");

const codingActivitySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        // One activity record per user per UTC calendar day
        dateKey: {
            type: String,
            required: true,
        },

        approvedSubmissions: {
            type: Number,
            default: 0,
        },
    },
    {
        timestamps: true,
    }
);

codingActivitySchema.index(
    { user: 1, dateKey: 1 },
    { unique: true }
);

module.exports = mongoose.model(
    "CodingActivity",
    codingActivitySchema
);
