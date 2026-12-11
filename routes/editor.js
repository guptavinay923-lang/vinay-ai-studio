const express = require("express");
const auth = require("../middleware/auth");

const router = express.Router();

router.post("/process", auth, async (req, res) => {
  try {
    const { projectId, operation } = req.body;

    if (!projectId || !operation) {
      return res.status(400).json({
        success: false,
        message: "Project ID and operation are required."
      });
    }

    const allowedOperations = [
      "trim",
      "resize",
      "merge",
      "add-audio",
      "extract-audio"
    ];

    if (!allowedOperations.includes(operation)) {
      return res.status(400).json({
        success: false,
        message: "Unsupported editing operation."
      });
    }

    return res.status(501).json({
      success: false,
      message: "Video editing service is not connected yet.",
      operation
    });

  } catch (error) {
    console.error("Editor error:", error);

    return res.status(500).json({
      success: false,
      message: "Video editing failed."
    });
  }
});

module.exports = router;
