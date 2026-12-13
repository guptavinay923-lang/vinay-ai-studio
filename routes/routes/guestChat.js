
const express = require("express");
const mongoose = require("mongoose");
const GuestMessage = require("../models/GuestMessage");
const authMiddleware = require("../middleware/auth");

const router = express.Router();

const validVisitorId = (id) =>
  typeof id === "string" &&
  /^[0-9a-f-]{36}$/i.test(id);

const cleanText = (value, maxLength) =>
  typeof value === "string"
    ? value.trim().slice(0, maxLength)
    : "";

// PUBLIC: Visitor sends a message
router.post("/message", async (req, res) => {
  try {
    const { visitorId, visitorName, message } = req.body;

    if (!validVisitorId(visitorId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid visitor ID"
      });
    }

    const safeMessage = cleanText(message, 3000);

    if (!safeMessage) {
      return res.status(400).json({
        success: false,
        message: "Message is required"
      });
    }

    const saved = await GuestMessage.create({
      visitorId,
      visitorName: cleanText(visitorName, 60) || "Website Visitor",
      message: safeMessage
    });

    res.status(201).json({
      success: true,
      message: "Message sent",
      data: {
        id: saved._id,
        createdAt: saved.createdAt
      }
    });
  } catch (error) {
    console.error("Guest chat send error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to send message"
    });
  }
});

// PUBLIC: Visitor checks replies using their private visitor ID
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
      .select("message ownerReply status createdAt updatedAt");

    res.json({ success: true, messages });
  } catch (error) {
    console.error("Guest chat conversation error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load conversation"
    });
  }
});

// OWNER ONLY: View inbox
router.get("/owner/messages", authMiddleware, async (req, res) => {
  try {
    const messages = await GuestMessage.find()
      .sort({ createdAt: -1 })
      .limit(200);

    res.json({ success: true, messages });
  } catch (error) {
    console.error("Owner inbox error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to load inbox"
    });
  }
});

// OWNER ONLY: Unread count
router.get("/owner/unread-count", authMiddleware, async (req, res) => {
  try {
    const count = await GuestMessage.countDocuments({
      status: "unread"
    });

    res.json({ success: true, count });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to get unread count"
    });
  }
});

// OWNER ONLY: Reply to visitor
router.patch("/owner/messages/:id/reply", authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const reply = cleanText(req.body.reply, 3000);

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID"
      });
    }

    if (!reply) {
      return res.status(400).json({
        success: false,
        message: "Reply is required"
      });
    }

    const updated = await GuestMessage.findByIdAndUpdate(
      id,
      {
        ownerReply: reply,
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
      message: "Reply saved",
      data: updated
    });
  } catch (error) {
    console.error("Owner reply error:", error);
    res.status(500).json({
      success: false,
      message: "Unable to save reply"
    });
  }
});

module.exports = router;
