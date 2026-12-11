const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const GenerationJob = require("../models/GenerationJob");

const router = express.Router();

// Create a generation job
router.post("/", auth, async (req, res) => {
  try {
    const {
      prompt,
      generationType,
      style,
      duration
    } = req.body;

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        message: "Video prompt is required."
      });
    }

    const allowedTypes = [
      "text-to-video",
      "image-to-video"
    ];

    if (!allowedTypes.includes(generationType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid generation type."
      });
    }

    const videoDuration = Number(duration || 10);

    if (
      !Number.isInteger(videoDuration) ||
      videoDuration < 1 ||
      videoDuration > 300
    ) {
      return res.status(400).json({
        success: false,
        message: "Duration must be between 1 and 300 seconds."
      });
    }

    const job = await GenerationJob.create({
      user: req.user.id,
      prompt: prompt.trim(),
      generationType,
      style: style || "realistic",
      duration: videoDuration,
      status: "queued"
    });

    return res.status(201).json({
      success: true,
      message: "Generation job created.",
      job
    });

  } catch (error) {
    console.error("Generation job error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not create generation job."
    });
  }
});

// Get user's generation jobs
router.get("/", auth, async (req, res) => {
  try {
    const jobs = await GenerationJob.find({
      user: req.user.id
    })
      .sort({ createdAt: -1 })
      .limit(50);

    return res.json({
      success: true,
      jobs
    });

  } catch (error) {
    console.error("Generation history error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load generation history."
    });
  }
});

// Get one generation job
router.get("/:id", auth, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID."
      });
    }

    const job = await GenerationJob.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Generation job not found."
      });
    }

    return res.json({
      success: true,
      job
    });

  } catch (error) {
    console.error("Generation status error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load generation status."
    });
  }
});

module.exports = router;
