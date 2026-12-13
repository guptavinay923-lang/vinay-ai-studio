
const mongoose = require("mongoose");

const chatMessageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ["user", "assistant"],
    required: true
  },
  content: {
    type: String,
    required: true,
    maxlength: 10000
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

const chatConversationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: "नई बातचीत"
    },
    messages: {
      type: [chatMessageSchema],
      default: []
    }
  },
  { timestamps: true }
);

chatConversationSchema.index({ user: 1, updatedAt: -1 });

module.exports = mongoose.model(
  "ChatConversation",
  chatConversationSchema
);
