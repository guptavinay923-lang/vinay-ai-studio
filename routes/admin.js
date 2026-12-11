const express = require("express");
const auth = require("../middleware/auth");
const User = require("../models/User");
const Project = require("../models/Project");
const Payment = require("../models/Payment");

const router = express.Router();

// Admin access check
function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required."
    });
  }

  next();
}

// Dashboard statistics
router.get("/dashboard", auth, adminOnly, async (req, res) => {
  try {
    const [totalUsers, totalProjects, totalPayments] =
      await Promise.all([
        User.countDocuments(),
        Project.countDocuments(),
        Payment.countDocuments({ status: "success" })
      ]);

    return res.json({
      success: true,
      dashboard: {
        totalUsers,
        totalProjects,
        successfulPayments: totalPayments
      }
    });

  } catch (error) {
    console.error("Admin dashboard error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load admin dashboard."
    });
  }
});

// User list
router.get("/users", auth, adminOnly, async (req, res) => {
  try {
    const users = await User.find()
      .select("-password")
      .sort({ createdAt: -1 })
      .limit(100);

    return res.json({
      success: true,
      users
    });

  } catch (error) {
    console.error("Admin users error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load users."
    });
  }
});

module.exports = router;
