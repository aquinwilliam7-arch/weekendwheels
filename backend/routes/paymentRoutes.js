const express = require("express");
const router = express.Router();

const {
  createOrder,
  verifyPayment,
  recordPaymentFailure,
  getMyPayments,
  handleWebhook,
} = require("../controller/paymentController");
const { protect } = require("../middleware/authMiddleware");

// Rider payment endpoints
router.post("/create-order", protect, createOrder);
router.post("/verify", protect, verifyPayment);
router.post("/failure", protect, recordPaymentFailure);
router.get("/my", protect, getMyPayments);

// Razorpay server-to-server webhook
router.post("/webhook", handleWebhook);

module.exports = router;
