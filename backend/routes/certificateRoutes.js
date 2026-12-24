const express = require("express");
const mongoose = require("mongoose");
const Certificate = require("../models/Certificate");
const authMiddleware = require("../middleware/authMiddleware");
const {
    ensureCertificateForUser,
    syncCertificatesForUser
} = require("../utils/certificateHelper");

const router = express.Router();

// Get all certificates earned by the logged-in user (auto-syncing eligible ones)
router.get("/my", authMiddleware, async (req, res) => {
    try {
        const certificates = await syncCertificatesForUser(req.user.userId);
        res.status(200).json(certificates);
    } catch (error) {
        console.error("Certificates fetch error:", error);
        res.status(500).json({
            message: "Failed to load certificates"
        });
    }
});

// Get (or auto-generate if eligible) the logged-in user's certificate for a challenge
router.get("/challenge/:challengeId", authMiddleware, async (req, res) => {
    try {
        const { challengeId } = req.params;

        if (!mongoose.isValidObjectId(challengeId)) {
            return res.status(400).json({
                message: "Invalid challenge ID"
            });
        }

        const result = await ensureCertificateForUser(
            req.user.userId,
            challengeId
        );

        res.status(200).json(result);
    } catch (error) {
        console.error("Challenge certificate error:", error);
        res.status(500).json({
            message: "Failed to load certificate status"
        });
    }
});

// Public verification endpoint for a certificate code
router.get("/verify/:code", async (req, res) => {
    try {
        const code = String(req.params.code || "").trim().toUpperCase();

        if (!/^CT-\d{4}-[A-F0-9]{8}$/.test(code)) {
            return res.status(400).json({
                valid: false,
                message: "Invalid certificate code format"
            });
        }

        const certificate = await Certificate.findOne({
            certificateCode: code
        }).select(
            "username challengeTitle challengeCategory challengeDifficulty challengeDuration totalTasks totalPoints certificateCode completedAt"
        );

        if (!certificate) {
            return res.status(404).json({
                valid: false,
                message: "Certificate not found"
            });
        }

        res.status(200).json({
            valid: true,
            certificate
        });
    } catch (error) {
        console.error("Verify certificate error:", error);
        res.status(500).json({
            valid: false,
            message: "Failed to verify certificate"
        });
    }
});

module.exports = router;
