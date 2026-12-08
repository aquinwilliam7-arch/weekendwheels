

const express = require("express");
const router = express.Router();

const {
  registerUser,
  verifyRegistrationOTP,
  resendRegistrationOTP,
  login,
  adminLogin,
  verifyAdminLoginOTP,
  getMe,
  forgotPassword,
  verifyOtp,
  resetPassword,
} = require("../controller/authController");

const { protect } = require("../middleware/authMiddleware");

// Registration
router.post("/register", registerUser);
router.post("/verify-registration-otp", verifyRegistrationOTP);
router.post("/resend-registration-otp", resendRegistrationOTP);

// Rider Login - No OTP
router.post("/login", login);

// Admin Login - OTP Required
router.post("/admin/login", adminLogin);
router.post("/admin/verify-login-otp", verifyAdminLoginOTP);

// Protected User Route
router.get("/me", protect, getMe);

// Forgot Password
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);

module.exports = router;

