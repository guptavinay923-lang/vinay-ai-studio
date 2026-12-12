const express = require("express");
const authMiddleware = require("../middleware/auth");
const chatProvider = require("../services/chatProvider");

const router = express.Router();

router.use(authMiddleware);

router.post("/", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (
      typeof message !== "string" ||
      message.trim().length === 0 ||
      message.length > 10000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid message."
      });
    }

    if (!Array.isArray(history) || history.length > 20) {
      return res.status(400).json({
        success: false,
        message: "Chat history is invalid."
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

    return res.status(503).json({
      success: false,
      message: "AI Assistant is temporarily unavailable."
    });
  }
});

module.exports = router;
