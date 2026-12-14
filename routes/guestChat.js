
const express = require("express");
const crypto = require("crypto");
const router = express.Router();

const GuestMessage = require("../models/GuestMessage");
const GuestVisitor = require("../models/GuestVisitor");
const authMiddleware = require("../middleware/auth");
const guestVisitorAuth = require("../middleware/guestVisitorAuth");
function ownerOnly(req, res, next) {
  const ownerEmail = (process.env.OWNER_EMAIL || "")
    .trim()
    .toLowerCase();

  if (
    !ownerEmail ||
    !req.user ||
    req.user.role !== "admin" ||
    String(req.user.email || "").trim().toLowerCase() !== ownerEmail
  ) {
    return res.status(403).json({
      success: false,
      message: "Only the Owner can access visitor inbox."
    });
  }

  return next();
}

const validVisitorId = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id || "");

const validToken = (token) =>
  typeof token === "string" && /^[0-9a-f]{64}$/i.test(token);

const hashToken = (token) =>
  crypto.createHash("sha256").update(token).digest("hex");

const safeHashCompare = (first, second) => {
  if (
    typeof first !== "string" ||
    typeof second !== "string" ||
    !/^[0-9a-f]{64}$/i.test(first) ||
    !/^[0-9a-f]{64}$/i.test(second)
  ) {
    return false;
  }

  return crypto.timingSafeEqual(
    Buffer.from(first, "hex"),
    Buffer.from(second, "hex")
  );
};

// Register or validate a visitor session
router.post("/session", async (req, res) => {
  try {
    const { visitorId, token } = req.body || {};

    if (!validVisitorId(visitorId) || !validToken(token)) {
      return res.status(400).json({
        success: false,
        message: "Invalid visitor session details."
      });
    }

    const tokenHash = hashToken(token);
    const existing = await GuestVisitor.findOne({ visitorId });

    if (existing) {
      if (!safeHashCompare(existing.tokenHash, tokenHash)) {
        return res.status(403).json({
          success: false,
          message: "Visitor session access denied."
        });
      }

      return res.json({
        success: true,
        message: "Visitor session verified."
      });
    }

    await GuestVisitor.create({
      visitorId,
      tokenHash
    });

    return res.status(201).json({
      success: true,
      message: "Visitor session created."
    });
  } catch (error) {
    console.error("Visitor session error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Visitor session already exists. Please try again."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create visitor session."
    });
  }
});

// Visitor sends a message
router.post("/message", guestVisitorAuth, async (req, res) => {
  try {
    const { visitorName, message } = req.body || {};

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 3000
    ) {
      return res.status(400).json({
        success: false,
        message: "Message is required (maximum 3000 characters)."
      });
    }

    const name =
      typeof visitorName === "string" && visitorName.trim()
        ? visitorName.trim().slice(0, 60)
        : "Website Visitor";

    const saved = await GuestMessage.create({
      visitorId: req.visitorId,
      visitorName: name,
      message: message.trim()
    });

    return res.status(201).json({
      success: true,
      message: "Message sent successfully.",
      data: saved
    });
  } catch (error) {
    console.error("Guest chat message error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to send message."
    });
  }
});

// Visitor checks their conversation
router.get(
  "/conversation/:visitorId",
  guestVisitorAuth,
  async (req, res) => {
    try {
      const messages = await GuestMessage.find({
        visitorId: req.visitorId
      })
        .sort({ createdAt: 1 })
        .lean();

      return res.json({
        success: true,
        messages
      });
    } catch (error) {
      console.error("Guest chat conversation error:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to load conversation."
      });
    }
  }
);

// Owner inbox
router.get("/owner/messages", authMiddleware, ownerOnly, async (req, res) => {
  try {
    const messages = await GuestMessage.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return res.json({
      success: true,
      messages
    });
  } catch (error) {
    console.error("Owner inbox error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load inbox."
    });
  }
});

// Owner unread count
router.get("/owner/unread-count", authMiddleware, ownerOnly, async (req, res) => {
  try {
    const count = await GuestMessage.countDocuments({
      status: "unread"
    });

    return res.json({
      success: true,
      count
    });
  } catch (error) {
    console.error("Unread count error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to get unread count."
    });
  }
});

// Owner replies to visitor
router.patch(
  "/owner/messages/:id/reply",
  authMiddleware,
  ownerOnly,
  async (req, res) => {
    try {
      const { reply } = req.body || {};

      if (
        typeof reply !== "string" ||
        !reply.trim() ||
        reply.length > 3000
      ) {
        return res.status(400).json({
          success: false,
          message: "Reply is required (maximum 3000 characters)."
        });
      }

      const updated = await GuestMessage.findByIdAndUpdate(
        req.params.id,
        {
          ownerReply: reply.trim(),
          status: "replied"
        },
        { new: true, runValidators: true }
      );

      if (!updated) {
        return res.status(404).json({
          success: false,
          message: "Message not found."
        });
      }

      return res.json({
        success: true,
        message: "Reply sent successfully.",
        data: updated
      });
    } catch (error) {
      console.error("Owner reply error:", error);
      return res.status(500).json({
        success: false,
        message: "Unable to send reply."
      });
    }
  }
);

module.exports = router;
