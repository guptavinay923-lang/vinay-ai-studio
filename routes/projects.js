
const express = require("express");
const mongoose = require("mongoose");
const Project = require("../models/Project");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

router.use(authMiddleware);

// Create a project
router.post("/", async (req, res) => {
  try {
    const { title, type, prompt, duration } = req.body;

    if (!title || !type) {
      return res.status(400).json({
        success: false,
        message: "Title and project type are required."
      });
    }

    const project = await Project.create({
      user: req.user.id,
      title,
      type,
      prompt: prompt || "",
      duration: Number(duration) || 0
    });

    res.status(201).json({
      success: true,
      project
    });
  } catch (error) {
    console.error("Create project error:", error);
    res.status(500).json({
      success: false,
      message: "Could not create project."
    });
  }
});

// Get logged-in user's projects
router.get("/", async (req, res) => {
  try {
    const projects = await Project.find({
      user: req.user.id
    }).sort({ createdAt: -1 });

    res.json({
      success: true,
      projects
    });
  } catch (error) {
    console.error("Load projects error:", error);
    res.status(500).json({
      success: false,
      message: "Could not load projects."
    });
  }
});

// Update a project owned by the logged-in user
router.put("/:id", async (req, res) => {
  try {
    const { title, prompt } = req.body;

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID."
      });
    }

    if (typeof title !== "string" || !title.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project title is required."
      });
    }

    if (prompt !== undefined && typeof prompt !== "string") {
      return res.status(400).json({
        success: false,
        message: "Invalid project prompt."
      });
    }

    const project = await Project.findOne({
      _id: req.params.id,
      user: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found."
      });
    }

    project.title = title.trim();

    if (prompt !== undefined) {
      const oldPrompt = project.prompt || "";
      const newPrompt = prompt.trim();

      // Preserve uploaded image ID markers for thumbnail previews
      const markerMatch = oldPrompt.match(
        /\[VINAY_IMAGE_ID:[a-f0-9]{24}\]/i
      );

      const legacyMarkerMatch = oldPrompt.match(
        /Uploaded Image ID:\s*[a-f0-9]{24}/i
      );

      let updatedPrompt = newPrompt;

      if (markerMatch && !updatedPrompt.includes(markerMatch[0])) {
        updatedPrompt += "\n" + markerMatch[0];
      } else if (
        legacyMarkerMatch &&
        !updatedPrompt.includes(legacyMarkerMatch[0])
      ) {
        updatedPrompt += "\n" + legacyMarkerMatch[0];
      }

      project.prompt = updatedPrompt;
    }

    await project.save();

    res.json({
      success: true,
      message: "Project updated successfully.",
      project
    });
  } catch (error) {
    console.error("Update project error:", error);
    res.status(500).json({
      success: false,
      message: "Could not update project."
    });
  }
});

// Delete a project owned by the logged-in user
router.delete("/:id", async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID."
      });
    }

    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found."
      });
    }

    res.json({
      success: true,
      message: "Project deleted."
    });
  } catch (error) {
    console.error("Delete project error:", error);
    res.status(500).json({
      success: false,
      message: "Could not delete project."
    });
  }
});

module.exports = router;
