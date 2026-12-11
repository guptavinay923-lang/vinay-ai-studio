const mongoose = require("mongoose");

const usageSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true
    },

    operation: {
      type: String,
      enum: [
        "video",
        "image-to-video",
        "voice",
        "thumbnail",
        "editing"
      ],
      required: true
    },

    status: {
      type: String,
      enum: ["pending", "processing", "completed", "failed"],
      default: "pending"
    },

    provider: {
      type: String,
      default: "not-configured"
    },

    creditsUsed: {
      type: Number,
      default: 0,
      min: 0
    },

    durationSeconds: {
      type: Number,
      default: 0,
      min: 0
    },

    errorMessage: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

usageSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model("Usage", usageSchema);
