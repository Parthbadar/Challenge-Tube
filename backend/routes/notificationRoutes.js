const express = require("express");
const Notification = require("../models/Notification");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();


// Get all notifications for logged-in user
router.get("/", authMiddleware, async (req, res) => {
    try {

        const notifications = await Notification.find({
            user: req.user.userId
        }).sort({
            createdAt: -1
        });

        res.status(200).json(notifications);

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Server error"
        });

    }
});


// Mark notification as read
router.patch("/:id/read", authMiddleware, async (req, res) => {
    try {

        const notification = await Notification.findOne({
            _id: req.params.id,
            user: req.user.userId
        });

        if (!notification) {
            return res.status(404).json({
                message: "Notification not found"
            });
        }

        notification.isRead = true;

        await notification.save();

        res.status(200).json({
            message: "Notification marked as read",
            notification
        });

    } catch (error) {

        console.log(error);

        res.status(500).json({
            message: "Server error"
        });

    }
});


module.exports = router;