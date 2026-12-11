const express = require("express");
const auth = require("../middleware/auth");
const Usage = require("../models/Usage");

const router = express.Router();

// Get current user's usage history
router.get("/", auth, async (req, res) => {
  try {
    const records = await Usage.find({
      user: req.user.id
    })
      .sort({ createdAt: -1 })
      .limit(100)
      .select("operation status provider creditsUsed durationSeconds createdAt");

    const summary = await Usage.aggregate([
      {
        $match: {
          user: new (require("mongoose").Types.ObjectId)(req.user.id)
        }
      },
      {
        $group: {
          _id: "$operation",
          total: { $sum: 1 },
          completed: {
            $sum: {
              $cond: [{ $eq: ["$status", "completed"] }, 1, 0]
            }
          },
          failed: {
            $sum: {
              $cond: [{ $eq: ["$status", "failed"] }, 1, 0]
            }
          },
          creditsUsed: { $sum: "$creditsUsed" }
        }
      }
    ]);

    return res.json({
      success: true,
      history: records,
      summary
    });
  } catch (error) {
    console.error("Usage history error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load usage history."
    });
  }
});

module.exports = router;
