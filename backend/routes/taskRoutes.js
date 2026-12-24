const express = require("express");
const mongoose = require("mongoose");
const Task = require("../models/Task");
const Challenge = require("../models/Challenge");
const Submission = require("../models/Submission");
const authMiddleware = require("../middleware/authMiddleware");
const { isSafeHttpUrl } = require("../middleware/security");

const router = express.Router();
// Create a new task
router.post("/", authMiddleware, async (req, res) => {
    try {
        const {
            challengeId,
            title,
            description,
            day,
            points
        } = req.body;

        const cleanTitle = String(title || "").trim();
        const cleanDescription = String(description || "").trim();
        const parsedDay = Number(day);
        const parsedPoints = Number(points);

        // Check required fields (allow 0 points while still rejecting missing/empty values)
        if (
            !challengeId ||
            !cleanTitle ||
            !cleanDescription ||
            day === undefined ||
            day === "" ||
            points === undefined ||
            points === ""
        ) {
            return res.status(400).json({
                message: "All fields are required"
            });
        }

        if (!mongoose.isValidObjectId(challengeId)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        if (!Number.isInteger(parsedDay) || parsedDay < 1) {
            return res.status(400).json({
                message: "Day must be a whole number of at least 1"
            });
        }

        if (!Number.isFinite(parsedPoints) || parsedPoints < 0) {
            return res.status(400).json({
                message: "Points must be a non-negative number"
            });
        }

        // Check if challenge exists
        const challenge = await Challenge.findById(challengeId);

        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        // Check if logged-in user is the creator
        if (
            challenge.creator.toString() !==
            req.user.userId.toString()
        ) {
            return res.status(403).json({
                message: "Only the challenge creator can add tasks"
            });
        }

        // Check if task already exists for this day
        const existingTask = await Task.findOne({
            challenge: challengeId,
            day: parsedDay
        });

        if (existingTask) {
            return res.status(400).json({
                message: `Task for Day ${parsedDay} already exists`
            });
        }

        // Create task
        const task = new Task({
            challenge: challengeId,
            title: cleanTitle,
            description: cleanDescription,
            day: parsedDay,
            points: parsedPoints
        });

        await task.save();

        res.status(201).json({
            message: "Task created successfully",
            task
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Submit solution for a task
router.post("/:taskId/submit", authMiddleware, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.taskId)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(req.params.taskId);

        // Check if task exists
        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const userId = req.user.userId;

        // Check if user joined the challenge
        const challenge = await Challenge.findById(task.challenge);

        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        const hasJoined = challenge.participants.some(
            (participant) => participant.toString() === userId.toString()
        );

        if (!hasJoined) {
            return res.status(403).json({
                message: "You must join the challenge before submitting"
            });
        }

        const { solutionUrl } = req.body;

        if (!isSafeHttpUrl(solutionUrl)) {
            return res.status(400).json({
                message: "Please provide a valid http:// or https:// solution URL"
            });
        }

        // Check if user already submitted this task
        const existingSubmission = await Submission.findOne({
            user: userId,
            task: task._id
        });

        if (existingSubmission) {
            return res.status(400).json({
                message: "You already submitted this task"
            });
        }

        // Create submission
        const submission = new Submission({
            user: userId,
            challenge: task.challenge,
            task: task._id,
            solutionUrl: solutionUrl.trim()
        });

        await submission.save();

        res.status(201).json({
            message: "Solution submitted successfully",
            submission
        });

    } catch (error) {
        if (error.code === 11000) {
            return res.status(400).json({
                message: "You already submitted this task"
            });
        }

        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Get all tasks for a challenge
router.get("/challenge/:challengeId", async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.challengeId)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        const tasks = await Task.find({
            challenge: req.params.challengeId
        }).sort({ day: 1 });

        res.json(tasks);

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Delete task
router.delete("/:taskId", authMiddleware, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.taskId)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        const challenge = await Challenge.findById(task.challenge);

        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        // Only challenge creator can delete task
        if (
            challenge.creator.toString() !==
            req.user.userId.toString()
        ) {
            return res.status(403).json({
                message: "Only challenge creator can delete tasks"
            });
        }

        await Promise.all([
            Task.findByIdAndDelete(req.params.taskId),
            Submission.deleteMany({ task: req.params.taskId })
        ]);

        res.json({
            message: "Task and related submissions deleted successfully"
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});

// Update task
router.put("/:taskId", authMiddleware, async (req, res) => {
    try {
        if (!mongoose.isValidObjectId(req.params.taskId)) {
            return res.status(400).json({
                message: "Invalid task ID"
            });
        }

        const task = await Task.findById(req.params.taskId);

        if (!task) {
            return res.status(404).json({
                message: "Task not found"
            });
        }

        // Find challenge
        const challenge = await Challenge.findById(task.challenge);

        if (!challenge) {
            return res.status(404).json({
                message: "Challenge not found"
            });
        }

        // Only challenge creator can update task
        if (
            challenge.creator.toString() !==
            req.user.userId.toString()
        ) {
            return res.status(403).json({
                message: "Only challenge creator can update tasks"
            });
        }

        const {
            title,
            description,
            day,
            points
        } = req.body;

        if (title !== undefined) {
            const cleanTitle = String(title).trim();
            if (!cleanTitle) {
                return res.status(400).json({
                    message: "Task title cannot be empty"
                });
            }
            task.title = cleanTitle;
        }

        if (description !== undefined) {
            const cleanDescription = String(description).trim();
            if (!cleanDescription) {
                return res.status(400).json({
                    message: "Task description cannot be empty"
                });
            }
            task.description = cleanDescription;
        }

        if (day !== undefined) {
            const parsedDay = Number(day);
            if (!Number.isInteger(parsedDay) || parsedDay < 1) {
                return res.status(400).json({
                    message: "Day must be a whole number of at least 1"
                });
            }
            if (parsedDay !== task.day) {
                const duplicateDay = await Task.findOne({
                    _id: { $ne: task._id },
                    challenge: task.challenge,
                    day: parsedDay
                }).select("_id");
                if (duplicateDay) {
                    return res.status(400).json({
                        message: `Task for Day ${parsedDay} already exists`
                    });
                }
            }
            task.day = parsedDay;
        }

        // Preserve explicit 0 points (do not use `points || task.points`)
        if (points !== undefined) {
            const parsedPoints = Number(points);
            if (points === "" || !Number.isFinite(parsedPoints) || parsedPoints < 0) {
                return res.status(400).json({
                    message: "Points must be a non-negative number"
                });
            }
            task.points = parsedPoints;
        }

        await task.save();

        res.json({
            message: "Task updated successfully",
            task
        });

    } catch (error) {
        console.log(error);

        res.status(500).json({
            message: "Server error"
        });
    }
});


module.exports = router;