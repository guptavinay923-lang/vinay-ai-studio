
const express = require("express");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const rateLimit = require("../middleware/rateLimit");

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5
});

const registerLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5
});
const router = express.Router();

function getOwnerEmail() {
  return (process.env.OWNER_EMAIL || "").trim().toLowerCase();
}

function createToken(user) {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is not configured");
  }

  return jwt.sign(
    {
      id: user._id.toString(),
      email: user.email,
      role: "admin"
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

// Only the designated owner can register.
router.post("/register", registerLimiter, async (req, res) => {
  try {
    const ownerEmail = getOwnerEmail();

    if (!ownerEmail) {
      return res.status(503).json({
        success: false,
        message: "Owner account is not configured on the server."
      });
    }

    const { name, email, password } = req.body;

    if (
      typeof name !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string" ||
      !name.trim() ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Name, email and password are required."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedEmail !== ownerEmail) {
      return res.status(403).json({
        success: false,
        message: "Private platform. Registration is restricted to the owner."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters."
      });
    }

    const existingUser = await User.findOne({ email: ownerEmail });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "Owner account already exists. Please log in."
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: ownerEmail,
      password,
      role: "admin"
    });

    const token = createToken(user);

    return res.status(201).json({
      success: true,
      message: "Owner registration successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: "admin"
      }
    });
  } catch (error) {
    console.error("Owner registration error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Registration failed."
    });
  }
});

// Only the designated owner can log in.
try
  router.post("/login", loginLimiter, async (req, res) => { {
    const ownerEmail = getOwnerEmail();

    if (!ownerEmail) {
      return res.status(503).json({
        success: false,
        message: "Owner account is not configured on the server."
      });
    }

    const { email, password } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        success: false,
        message: "Email and password are required."
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    if (normalizedEmail !== ownerEmail) {
      return res.status(403).json({
        success: false,
        message: "Private platform. Access is restricted to the owner."
      });
    }

    const user = await User.findOne({ email: ownerEmail });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    // Promote the matching owner account if it was created earlier.
    if (user.role !== "admin") {
      user.role = "admin";
      await user.save();
    }

    const token = createToken(user);

    return res.json({
      success: true,
      message: "Owner login successful.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: "admin"
      }
    });
  } catch (error) {
    console.error("Owner login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Login failed."
    });
  }
});

module.exports = router;
