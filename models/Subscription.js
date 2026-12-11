const mongoose = require("mongoose");

const subscriptionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true
    },

    plan: {
      type: String,
      enum: ["free", "basic", "pro", "premium"],
      default: "free"
    },

    status: {
      type: String,
      enum: ["active", "expired", "cancelled", "pending"],
      default: "active"
    },

    billingCycle: {
      type: String,
      enum: ["monthly", "yearly", "free"],
      default: "free"
    },

    videoCredits: {
      type: Number,
      default: 5,
      min: 0
    },

    usedCredits: {
      type: Number,
      default: 0,
      min: 0
    },

    startDate: {
      type: Date,
      default: Date.now
    },

    endDate: {
      type: Date,
      default: null
    },

    paymentProvider: {
      type: String,
      default: ""
    },

    paymentReference: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model(
  "Subscription",
  subscriptionSchema
);
