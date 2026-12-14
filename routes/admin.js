
const express = require("express");
const mongoose = require("mongoose");
const auth = require("../middleware/auth");
const User = require("../models/User");
const Project = require("../models/Project");
const Payment = require("../models/Payment");

const router = express.Router();

// Only the configured Owner can use admin APIs
function adminOnly(req, res, next) {
  const ownerEmail = (process.env.OWNER_EMAIL || "")
    .trim()
    .toLowerCase();

  if (
    !ownerEmail ||
    !req.user ||
    req.user.role !== "admin" ||
    req.user.email.trim().toLowerCase() !== ownerEmail
  ) {
    return res.status(403).json({
      success: false,
      message: "Only the Owner can access admin controls."
    });
  }

  next();
}

// Admin Dashboard Statistics
router.get("/dashboard", auth, adminOnly, async (req, res) => {
  try {
    const [totalUsers, totalProjects, successfulPayments, pendingUsers] =
      await Promise.all([
        User.countDocuments(),
        Project.countDocuments(),
        Payment.countDocuments({ status: "success" }),
        User.countDocuments({
          role: "user",
          accountStatus: "pending"
        })
      ]);

    return res.json({
      success: true,
      dashboard: {
        totalUsers,
        totalProjects,
        successfulPayments,
        pendingUsers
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
        .select("-password -resetPasswordToken -resetPasswordExpires")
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

// List accounts waiting for Owner approval
router.get("/pending-users", auth, adminOnly, async (req, res) => {
  try {
    const users = await User.find({
      role: "user",
      accountStatus: "pending"
    })
      .select("_id name email createdAt accountStatus")
      .sort({ createdAt: 1 })
      .lean();

    return res.json({
      success: true,
      users
    });
  } catch (error) {
    console.error("Pending users error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not load pending users."
    });
  }
});

// Approve a normal user
router.patch("/users/:id/approve", auth, adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    const user = await User.findOne({
      _id: req.params.id,
      role: "user"
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    user.accountStatus = "approved";
    await user.save();

    return res.json({
      success: true,
      message: "User approved successfully."
    });
  } catch (error) {
    console.error("Approve user error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not approve user."
    });
  }
});

// Reject a normal user
router.patch("/users/:id/reject", auth, adminOnly, async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID."
      });
    }

    const user = await User.findOne({
      _id: req.params.id,
      role: "user"
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found."
      });
    }

    user.accountStatus = "rejected";
    await user.save();

    return res.json({
      success: true,
      message: "User request rejected."
    });
  } catch (error) {
    console.error("Reject user error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Could not reject user."
    });
  }
});

module.exports = router;
