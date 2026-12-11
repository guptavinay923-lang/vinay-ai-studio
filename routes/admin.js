
const express = require("express");
const auth = require("../middleware/auth");
const User = require("../models/User");
const Project = require("../models/Project");
const Payment = require("../models/Payment");

const router = express.Router();

function adminOnly(req, res, next) {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({
      success: false,
      message: "Admin access required."
    });
  }

  next();
}

// Admin Dashboard Statistics
router.get("/dashboard", auth, adminOnly, async (req, res) => {
  try {
    const [totalUsers, totalProjects, successfulPayments] =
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
        successfulPayments
      }
    });
  } catch (error) {
    console.error("Admin dashboard error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load admin dashboard."
    });
  }
});

// Admin User List with Pagination
router.get("/users", auth, adminOnly, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 20)
    );

    const skip = (page - 1) * limit;

    const [users, totalUsers] = await Promise.all([
      User.find()
        .select("-password")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      User.countDocuments()
    ]);

    return res.json({
      success: true,
      users,
      pagination: {
        currentPage: page,
        totalPages: Math.ceil(totalUsers / limit),
        totalUsers,
        limit
      }
    });
  } catch (error) {
    console.error("Admin users error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load users."
    });
  }
});

module.exports = router;
