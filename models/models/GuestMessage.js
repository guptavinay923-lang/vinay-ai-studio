
const mongoose = require("mongoose");

const guestMessageSchema = new mongoose.Schema(
  {
    visitorId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100
    },
    visitorName: {
      type: String,
      trim: true,
      maxlength: 60,
      default: "Website Visitor"
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 3000
    },
    ownerReply: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: ""
    },
    status: {
      type: String,
      enum: ["unread", "replied", "read"],
      default: "unread"
    }
  },
  {
    timestamps: true
  }
);

guestMessageSchema.index({ visitorId: 1, createdAt: -1 });
guestMessageSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model("GuestMessage", guestMessageSchema);
