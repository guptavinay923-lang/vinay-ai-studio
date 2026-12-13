
const express = require("express");
const router = express.Router();

const GuestMessage = require("../models/GuestMessage");
const authMiddleware = require("../middleware/auth");

const validVisitorId = (id) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);

// Visitor sends a message
router.post("/message", async (req, res) => {
  try {
    const { visitorId, visitorName, message } = req.body;

    if (!validVisitorId(visitorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid visitor ID"
      });
    }

    if (!message || !message.trim() || message.length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Message is required (maximum 3000 characters)"
      });
    }

    const saved = await GuestMessage.create({
      visitorId,
      visitorName: visitorName || "Website Visitor",
      message: message.trim()
    });

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: saved
    });
  } catch (error) {
    console.error("Guest chat message error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to send message"
    });
  }
});

// Visitor checks their conversation
router.get("/conversation/:visitorId", async (req, res) => {
  try {
    const { visitorId } = req.params;

    if (!validVisitorId(visitorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid visitor ID"
      });
    }

    const messages = await GuestMessage.find({ visitorId })
      .sort({ createdAt: 1 })
      .lean();

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    console.error("Guest chat conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load conversation"
    });
  }
});

// Owner inbox
router.get("/owner/messages", authMiddleware, async (req, res) => {
  try {
    const messages = await GuestMessage.find()
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    res.json({
      success: true,
      messages
    });
  } catch (error) {
    console.error("Owner inbox error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load inbox"
    });
  }
});

// Owner unread count
router.get("/owner/unread-count", authMiddleware, async (req, res) => {
  try {
    const count = await GuestMessage.countDocuments({
      status: "unread"
    });

    res.json({
      success: true,
      count
    });
  } catch (error) {
    console.error("Unread count error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to get unread count"
    });
  }
});

// Owner replies to visitor
router.patch("/owner/messages/:id/reply", authMiddleware, async (req, res) => {
  try {
    const { reply } = req.body;

    if (!reply || !reply.trim() || reply.length > 3000) {
      return res.status(400).json({
        success: false,
        message: "Reply is required (maximum 3000 characters)"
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
        message: "Message not found"
      });
    }

    res.json({
      success: true,
      message: "Reply sent successfully",
      data: updated
    });
  } catch (error) {
    console.error("Owner reply error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to send reply"
    });
  }
});

module.exports = router;
