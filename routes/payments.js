const express = require("express");
const auth = require("../middleware/auth");
const Payment = require("../models/Payment");

const router = express.Router();

// Get user's payment history
router.get("/history", auth, async (req, res) => {
  try {
    const payments = await Payment.find({
      user: req.user.id
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .select(
        "plan amount currency paymentProvider transactionId status paidAt createdAt"
      );

    return res.json({
      success: true,
      total: payments.length,
      payments
    });

  } catch (error) {
    console.error("Payment history error:", error);

    return res.status(500).json({
      success: false,
      message: "Could not load payment history."
    });
  }
});

module.exports = router;
