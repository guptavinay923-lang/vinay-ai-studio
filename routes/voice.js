const express = require("express");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/generate", auth, async (req, res) => {
  try {
    const {
      text,
      language,
      voice,
      emotion,
      speed
    } = req.body;

    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: "Text is required."
      });
    }

    if (text.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Text is too long. Maximum 10000 characters."
      });
    }

    return res.status(503).json({
      success: false,
      message: "Voice generation provider is not connected yet.",
      requested: {
        language: language || "auto",
        voice: voice || "default",
        emotion: emotion || "neutral",
        speed: speed || 1
      }
    });

  } catch (error) {
    console.error("Voice generation error:", error);

    return res.status(500).json({
      success: false,
      message: "Voice generation failed."
    });
  }
});

module.exports = router;
