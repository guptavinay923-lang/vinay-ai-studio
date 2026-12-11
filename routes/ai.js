
const express = require("express");
const Project = require("../models/Project");
const authMiddleware = require("../middleware/auth");
const aiProvider = require("../services/aiProvider");

const router = express.Router();

router.use(authMiddleware);

// Start AI video generation
router.post("/generate", async (req, res) => {
  try {
    const {
      prompt,
      type,
      duration,
      style,
      language
    } = req.body;

    if (!prompt || !type) {
      return res.status(400).json({
        success: false,
        message: "Prompt and video type are required."
      });
    }

    if (!["text-to-video", "image-to-video"].includes(type)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported video generation type."
      });
    }

    const videoDuration = Number(duration || 10);

    if (!Number.isFinite(videoDuration) ||
        videoDuration < 1 ||
        videoDuration > 300) {
      return res.status(400).json({
        success: false,
        message: "Duration must be between 1 and 300 seconds."
      });
    }

    if (!aiProvider || typeof aiProvider.generateVideo !== "function") {
      return res.status(503).json({
        success: false,
        message: "AI video provider is not configured yet."
      });
    }

    const project = await Project.create({
      user: req.user.id,
      title: prompt.slice(0, 60),
      type,
      prompt,
      duration: videoDuration,
      status: "queued"
    });

    const result = await aiProvider.generateVideo({
      prompt,
      type,
      duration: videoDuration,
      style,
      language,
      projectId: project._id.toString()
    });

    res.status(202).json({
      success: true,
      message: "Video generation request submitted.",
      projectId: project._id,
      providerJob: result
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Video generation request failed."
    });
  }
});

module.exports = router;
