const express = require("express");
const auth = require("../middleware/auth");
const Subscription = require("../models/Subscription");

const router = express.Router();

// Get current user's subscription
router.get("/me", auth, async (req, res) => {
  try {
    let subscription = await Subscription.findOne({
      user: req.user.id
    });

    if (!subscription) {
      subscription = await Subscription.create({
        user: req.user.id,
        plan: "free",
        status: "active",
        billingCycle: "free",
        videoCredits: 5,
        usedCredits: 0
      });
    }

    return res.json({
      success: true,
      subscription: {
        plan: subscription.plan,
        status: subscription.status,
        billingCycle: subscription.billingCycle,
        videoCredits: subscription.videoCredits,
        usedCredits: subscription.usedCredits,
        remainingCredits: Math.max(
          0,
          subscription.videoCredits - subscription.usedCredits
        ),
        startDate: subscription.startDate,
        endDate: subscription.endDate
      }
    });
  } catch (error) {
    console.error("Subscription error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load subscription."
    });
  }
});

module.exports = router;
