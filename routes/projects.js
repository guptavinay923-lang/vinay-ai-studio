
const express = require("express");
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
    res.status(500).json({
      success: false,
      message: "Could not load projects."
    });
  }
});

// Delete a project owned by the logged-in user
router.delete("/:id", async (req, res) => {
  try {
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
    res.status(500).json({
      success: false,
      message: "Could not delete project."
    });
  }
});

module.exports = router;
