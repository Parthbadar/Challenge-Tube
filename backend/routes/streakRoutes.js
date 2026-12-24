
const express = require("express");
const CodingActivity = require("../models/CodingActivity");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/me", authMiddleware, async (req, res) => {
    try {
        const activities = await CodingActivity.find({
            user: req.user.userId,
        }).sort({ dateKey: -1 });

        const dateSet = new Set(
            activities
                .filter((activity) => activity.approvedSubmissions > 0)
                .map((activity) => activity.dateKey)
        );

        const today = new Date().toISOString().slice(0, 10);

        const addDays = (dateKey, amount) => {
            const date = new Date(`${dateKey}T00:00:00.000Z`);
            date.setUTCDate(date.getUTCDate() + amount);
            return date.toISOString().slice(0, 10);
        };

        // Current streak continues from today or yesterday.
        let currentStreak = 0;
        let checkDate = dateSet.has(today)
            ? today
            : addDays(today, -1);

        while (dateSet.has(checkDate)) {
            currentStreak++;
            checkDate = addDays(checkDate, -1);
        }

        // Calculate the longest historical streak.
        const sortedDates = [...dateSet].sort();
        let longestStreak = 0;
        let runningStreak = 0;
        let previousDate = null;

        for (const dateKey of sortedDates) {
            if (
                previousDate &&
                addDays(previousDate, 1) === dateKey
            ) {
                runningStreak++;
            } else {
                runningStreak = 1;
            }

            longestStreak = Math.max(
                longestStreak,
                runningStreak
            );

            previousDate = dateKey;
        }

        res.json({
            currentStreak,
            longestStreak,
            totalActiveDays: dateSet.size,
            activities: activities.map((activity) => ({
                date: activity.dateKey,
                count: activity.approvedSubmissions,
            })),
        });
    } catch (error) {
        console.error("Streak API error:", error);
        res.status(500).json({
            message: "Failed to load coding streak",
        });
    }
});

module.exports = router;
