const express = require("express");
const plans = require("../config/plans");

const router = express.Router();

// Get all available plans
router.get("/", (req, res) => {
  try {
    const availablePlans = Object.entries(plans)
      .filter(([key, plan]) => plan.enabled)
      .map(([key, plan]) => ({
        id: key,
        name: plan.name,
        videoCredits: plan.videoCredits,
        maxVideoDuration: plan.maxVideoDuration,
        features: plan.features
      }));

    return res.json({
      success: true,
      plans: availablePlans
    });

  } catch (error) {
    console.error("Plans error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load plans."
    });
  }
});

module.exports = router;
