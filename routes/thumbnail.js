const express = require("express");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/generate", auth, async (req, res) => {
  try {
    const { prompt, title, style, aspectRatio } = req.body;

    if (!prompt || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        message: "Thumbnail prompt is required."
      });
    }

    if (prompt.length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Prompt is too long."
      });
    }

    return res.status(503).json({
      success: false,
      message: "Thumbnail generation provider is not connected yet.",
      requested: {
        title: title || "",
        style: style || "professional",
        aspectRatio: aspectRatio || "16:9"
      }
    });

  } catch (error) {
    console.error("Thumbnail generation error:", error);

    return res.status(500).json({
      success: false,
      message: "Thumbnail generation failed."
    });
  }
});

module.exports = router;
