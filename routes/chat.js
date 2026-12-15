
const express = require("express");
const mongoose = require("mongoose");
const authMiddleware = require("../middleware/auth");
const chatProvider = require("../services/chatProvider");
const ChatConversation = require("../models/ChatConversation");

const router = express.Router();

router.use(authMiddleware);

// सभी निजी बातचीत की सूची
router.get("/history", async (req, res) => {
  try {
    const conversations = await ChatConversation.find({
      user: req.user.id
    })
    .select("title updatedAt")
    .sort({ updatedAt: -1 })
    .lean();

    res.json({ success: true, conversations });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Chat history could not be loaded."
    });
  }
});

// एक बातचीत के सभी संदेश
router.get("/history/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID."
      });
    }

    const conversation = await ChatConversation.findOne({
      _id: req.params.id,
      user: req.user.id
    }).lean();

    if (!conversation) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found."
      });
    }

    res.json({ success: true, conversation });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Conversation could not be loaded."
    });
  }
});

// नई बातचीत या पुरानी बातचीत में संदेश भेजना
router.post("/", async (req, res) => {
  try {
    const { message, conversationId } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 10000
    ) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid message."
      });
    }

    let conversation;

    if (conversationId) {
      if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID."
        });
      }

      conversation = await ChatConversation.findOne({
        _id: conversationId,
        user: req.user.id
      });

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }
    } else {
      conversation = await ChatConversation.create({
        user: req.user.id,
        title: await chatProvider.generateTitle({
  message: message.trim()
}),
        messages: []
      });
    }

    const history = conversation.messages
      .slice(-20)
      .map(item => ({
        role: item.role,
        content: item.content
      }));

    conversation.messages.push({
      role: "user",
      content: message.trim()
    });

    const reply = await chatProvider.generateReply({
      message: message.trim(),
      history
    });

    conversation.messages.push({
      role: "assistant",
      content: reply
    });

    conversation.updatedAt = new Date();
    await conversation.save();

    res.json({
      success: true,
      reply,
      conversationId: conversation._id,
      title: conversation.title
    });

  } catch (error) {
    console.error("AI Chat Error:", error.message);

    res.status(503).json({
      success: false,
      message: "AI Assistant is temporarily unavailable."
    });
  }
});

// Free Local AI का जवाब निजी बातचीत में सेव करना
router.post("/local", async (req, res) => {
  try {
    const { message, reply, conversationId } = req.body;

    if (
      typeof message !== "string" ||
      !message.trim() ||
      message.length > 10000 ||
      typeof reply !== "string" ||
      !reply.trim() ||
      reply.length > 10000
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid message or AI reply."
      });
    }

    let conversation;

    if (conversationId) {
      if (!mongoose.isValidObjectId(conversationId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid conversation ID."
        });
      }

      conversation = await ChatConversation.findOne({
        _id: conversationId,
        user: req.user.id
      });

      if (!conversation) {
        return res.status(404).json({
          success: false,
          message: "Conversation not found."
        });
      }
    } else {
      conversation = await ChatConversation.create({
        user: req.user.id,
        title: message.trim().slice(0, 60),
        messages: []
      });
    }

    conversation.messages.push({
      role: "user",
      content: message.trim()
    });

    conversation.messages.push({
      role: "assistant",
      content: reply.trim()
    });

    conversation.updatedAt = new Date();
    await conversation.save();

    res.json({
      success: true,
      conversationId: conversation._id,
      title: conversation.title
    });

  } catch (error) {
    console.error("Local AI Save Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Local AI conversation could not be saved."
    });
  }
});


// अपनी बातचीत हटाना
router.delete("/history/:id", async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID."
      });
    }

    const deleted = await ChatConversation.findOneAndDelete({
      _id: req.params.id,
      user: req.user.id
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found."
      });
    }

    res.json({ success: true, message: "Conversation deleted." });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Conversation could not be deleted."
    });
  }
});

module.exports = router;
