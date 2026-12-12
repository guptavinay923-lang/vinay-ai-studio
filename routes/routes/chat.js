const express = require("express");
const authMiddleware = require("../middleware/auth");
const chatProvider = require("../services/chatProvider");

const router = express.Router();

// Only owner can use AI Assistant
router.use(authMiddleware);

// AI Chat endpoint
router.post("/", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        success: false,
        message: "Please enter a message."
      });
    }

    if (message.trim().length === 0 || message.length > 10000) {
      return res.status(400).json({
        success: false,
        message: "Message must contain 1 to 10000 characters."
      });
    }

    if (!Array.isArray(history) || history.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Chat history is invalid or too long."
      });
    }

    const safeHistory = history.map(item => {
      if (
        !item ||
        !["user", "assistant"].includes(item.role) ||
        typeof item.content !== "string" ||
        item.content.length > 10000
      ) {
        throw new Error("Invalid chat history.");
      }

      return {
        role: item.role,
        content: item.content
      };
    });

    if (!chatProvider ||
        typeof chatProvider.generateReply !== "function") {
      return res.status(503).json({
        success: false,
        message: "AI Chat provider is not connected yet."
      });
    }

    const reply = await chatProvider.generateReply({
      message: message.trim(),
      history: safeHistory
    });

    return res.json({
      success: true,
      reply
    });

  } catch (error) {
    console.error("AI Chat Error:", error.message);

    return res.status(500).json({
      success: false,
      message: "AI Assistant could not process your request."
    });
  }
});

module.exports = router;
