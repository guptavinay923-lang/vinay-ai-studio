
const express = require("express");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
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

const forgotLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  maxRequests: 3
});

const resetLimiter = rateLimit({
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
      role: user.role
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

function createMailer() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const port = Number(process.env.SMTP_PORT || 587);

  if (!host || !user || !pass) {
    throw new Error("Email service is not configured");
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: process.env.SMTP_SECURE === "true" || port === 465,
    auth: { user, pass }
  });
}


 // User registration - requires owner approval
router.post("/register", registerLimiter, async (req, res) => {
  try {
    const ownerEmail = getOwnerEmail();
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

    if (!ownerEmail) {
      return res.status(503).json({
        success: false,
        message: "Owner account is not configured."
      });
    }

    if (normalizedEmail === ownerEmail) {
      return res.status(403).json({
        success: false,
        message: "Owner account is already reserved."
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 8 characters."
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "This email is already registered."
      });
    }

    await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "user",
      accountStatus: "pending"
    });

    return res.status(201).json({
      success: true,
      message: "Registration successful. Please wait for Owner approval."
    });

  } catch (error) {
    console.error("User registration error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Registration failed."
    });
  }
});

  try {
    const ownerEmail = getOwnerEmail();

    if (!ownerEmail) {
      return res.status(503).json({
        success: false,
        message: "Owner account is not configured."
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

    if (email.trim().toLowerCase() !== ownerEmail) {
      return res.status(403).json({
        success: false,
        message: "Registration is restricted to the owner."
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

// Owner-only login
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const ownerEmail = getOwnerEmail();

    if (!ownerEmail) {
      return res.status(503).json({
        success: false,
        message: "Owner account is not configured."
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

    if (email.trim().toLowerCase() !== ownerEmail) {
      return res.status(403).json({
        success: false,
        message: "Access is restricted to the owner."
      });
    }

    const user = await User.findOne({ email: ownerEmail });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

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

// Send password reset OTP to the owner's email
router.post("/forgot-password", forgotLimiter, async (req, res) => {
  let user;

  try {
    const ownerEmail = getOwnerEmail();
    const email = typeof req.body.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "";

    if (!ownerEmail || email !== ownerEmail) {
      return res.json({
        success: true,
        message: "If the owner account exists, a reset code will be sent."
      });
    }

    user = await User.findOne({ email: ownerEmail });

    if (!user) {
      return res.json({
        success: true,
        message: "If the owner account exists, a reset code will be sent."
      });
    }

    const otp = crypto.randomInt(100000, 1000000).toString();
    const otpHash = crypto.createHash("sha256").update(otp).digest("hex");

    user.resetPasswordToken = otpHash;
    user.resetPasswordExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save();

    try {
      const mailer = createMailer();

      await mailer.sendMail({
        from: process.env.SMTP_FROM || process.env.SMTP_USER,
        to: ownerEmail,
        subject: "VINAY AI STUDIO - Password Reset Code",
        text:
          `Your password reset code is ${otp}.\n\n` +
          "This code expires in 10 minutes. Do not share it with anyone."
      });
    } catch (mailError) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpires = undefined;
      await user.save();
      throw mailError;
    }

    return res.json({
      success: true,
      message: "If the owner account exists, a reset code will be sent."
    });
  } catch (error) {
    console.error("Password reset email error:", error.message);
    return res.status(503).json({
      success: false,
      message: "Password reset email could not be sent. Please try again later."
    });
  }
});

// Verify OTP and set a new password
router.post("/reset-password", resetLimiter, async (req, res) => {
  try {
    const ownerEmail = getOwnerEmail();
    const { email, otp, newPassword } = req.body;

    if (
      !ownerEmail ||
      typeof email !== "string" ||
      email.trim().toLowerCase() !== ownerEmail ||
      typeof otp !== "string" ||
      !/^\d{6}$/.test(otp) ||
      typeof newPassword !== "string" ||
      newPassword.length < 8
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid owner email, 6-digit code and password of at least 8 characters are required."
      });
    }

    const user = await User.findOne({ email: ownerEmail });

    if (
      !user ||
      !user.resetPasswordToken ||
      !user.resetPasswordExpires ||
      user.resetPasswordExpires.getTime() < Date.now()
    ) {
      return res.status(400).json({
        success: false,
        message: "Reset code is invalid or expired. Request a new code."
      });
    }

    const submittedHash = crypto
      .createHash("sha256")
      .update(otp)
      .digest("hex");

    const storedHash = user.resetPasswordToken;

    const valid = crypto.timingSafeEqual(
      Buffer.from(submittedHash, "hex"),
      Buffer.from(storedHash, "hex")
    );

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "Incorrect reset code."
      });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    return res.json({
      success: true,
      message: "Password reset successful. You can now log in with your new password."
    });
  } catch (error) {
    console.error("Password reset error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Password reset failed."
    });
  }
});

module.exports = router;
