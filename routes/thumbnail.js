
const express = require("express");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

router.use(authMiddleware);

// Thumbnail generation request
router.post("/generate", async (req, res) => {
  try {
    const {
      title,
      style,
      imageUrl,
      format
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        message: "Thumbnail title is required."
      });
    }

    const allowedFormats = [
      "youtube",
      "shorts"
    ];

    if (format && !allowedFormats.includes(format)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported thumbnail format."
      });
    }

    res.status(503).json({
      success: false,
      message: "Thumbnail generation service is not connected yet.",
      requestedOptions: {
        title,
        style: style || "premium",
        imageUrl: imageUrl || null,
        format: format || "youtube"
      }
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Thumbnail request failed."
    });
  }
});

module.exports = router;
