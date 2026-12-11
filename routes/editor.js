
const express = require("express");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

router.use(authMiddleware);

// Video editing job
router.post("/process", async (req, res) => {
  try {
    const {
      videoUrl,
      operations
    } = req.body;

    if (!videoUrl || !Array.isArray(operations) ||
        operations.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Video URL and editing operations are required."
      });
    }

    const allowedOperations = [
      "trim",
      "merge",
      "add-audio",
      "add-text",
      "resize"
    ];

    const invalid = operations.some(
      operation => !allowedOperations.includes(operation.type)
    );

    if (invalid) {
      return res.status(400).json({
        success: false,
        message: "Unsupported editing operation."
      });
    }

    res.status(501).json({
      success: false,
      message: "Video editing engine is not connected yet."
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Video editing request failed."
    });
  }
});

module.exports = router;
