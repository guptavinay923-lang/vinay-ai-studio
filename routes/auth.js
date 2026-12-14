
const express = require("express");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const User = require("../models/User");
const rateLimit = require("../middleware/rateLimit");

const {
  assertExternalUsageAllowed
} = require("../services/costPermission");

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  maxRequests: 5,
  keyGenerator: req => {
    const email = typeof req.body?.email === "string"
      ? req.body.email.trim().toLowerCase()
      : "unknown";
    return `${req.ip || "unknown"}:${email}`;
  }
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
      role: user.role,
      tokenVersion: user.tokenVersion || 0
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

// REGISTER: New users require owner approval
router.post("/register", registerLimiter, async (req, res) => {
  try {
    const ownerEmail = getOwnerEmail();
    const { name, email, password } = req.body;

    if (!ownerEmail) {
      return res.status(503).json({
        success: false,
        message: "Owner account is not configured."
      });
    }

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

    if (normalizedEmail === ownerEmail) {
      return res.status(403).json({
        success: false,
        message: "Owner account is reserved."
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
    console.error("Registration error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Registration failed."
    });
  }
});

// LOGIN: Owner or approved normal user
router.post("/login", loginLimiter, async (req, res) => {
  try {
    const ownerEmail = getOwnerEmail();
    const { email, password } = req.body;

    if (!ownerEmail) {
      return res.status(503).json({
        success: false,
        message: "Owner account is not configured."
      });
    }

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

    const user = await User.findOne({
      email: normalizedEmail
    });

    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password."
      });
    }

    const isOwner = normalizedEmail === ownerEmail;

    if (isOwner) {
      if (user.role !== "admin") {
        user.role = "admin";
        await user.save();
      }
    } else {
      if (user.role !== "user") {
        return res.status(403).json({
          success: false,
          message: "Admin access is not permitted."
        });
      }

      if (user.accountStatus !== "approved") {
        return res.status(403).json({
          success: false,
          message:
            user.accountStatus === "rejected"
              ? "Your account request was rejected."
              : "Your account is waiting for Owner approval."
        });
      }
    }

    const token = createToken(user);

    return res.json({
      success: true,
      message: isOwner ? "Owner login successful." : "Login successful.",
      token,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role
      }
    });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({
      success: false,
      message: "Login failed."
    });
  }
});

// FORGOT PASSWORD: Send OTP to owner email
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
    const otpHash = crypto.createHash("sha256")
      .update(otp)
      .digest("hex");

    user.resetPasswordToken = otpHash;
    user.resetPasswordExpires = new Date(Date.now() + 10 * 60 * 1000);
    user.resetPasswordAttempts = 0;
    await user.save();

    try {
      // Block email sending unless Owner explicitly approves usage
      assertExternalUsageAllowed({
        service: "SMTP Password Reset Email",
        costType: "paid"
      });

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
      user.resetPasswordAttempts = 0;
      await user.save();
      throw mailError;
    }

    return res.json({
      success: true,
      message: "If the owner account exists, a reset code will be sent."
    });
  } catch (error) {
    console.error("Password reset email error:", error.message);

    return res.status(
      error.code === "EXTERNAL_USAGE_NOT_APPROVED" ? 403 : 503
    ).json({
      success: false,
      message:
        error.code === "EXTERNAL_USAGE_NOT_APPROVED"
          ? "Email service blocked: Owner permission required."
          : "Password reset email could not be sent. Please try again later."
    });
  }
});

// RESET PASSWORD: Verify OTP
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

    if ((user.resetPasswordAttempts || 0) >= 5) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect reset codes. Please request a new code."
      });
    }

    const submittedHash = crypto.createHash("sha256")
      .update(otp)
      .digest("hex");

    const storedHash = user.resetPasswordToken;

    const valid = crypto.timingSafeEqual(
      Buffer.from(submittedHash, "hex"),
      Buffer.from(storedHash, "hex")
    );

    if (!valid) {
      user.resetPasswordAttempts = (user.resetPasswordAttempts || 0) + 1;

      if (user.resetPasswordAttempts >= 5) {
        user.resetPasswordToken = undefined;
        user.resetPasswordExpires = undefined;
      }

      await user.save();

      return res.status(400).json({
        success: false,
        message: "Incorrect reset code."
      });
    }

    user.password = newPassword;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    user.resetPasswordAttempts = 0;

    // Revoke all previously issued login tokens
    user.tokenVersion = (user.tokenVersion || 0) + 1;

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
