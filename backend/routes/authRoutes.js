

const express = require("express");
const router = express.Router();

const {
  registerUser,
  verifyRegistrationOTP,
  resendRegistrationOTP,
  login,
  adminLogin,
  verifyAdminLoginOTP,
  getTotalUsers,
  getAllUsers,
  updateUserByAdmin,
  deleteUserByAdmin,
  googleLogin,
  googleCompleteProfile,
  getMe,
  uploadProfilePicture,
  forgotPassword,
  verifyOtp,
  resetPassword,
  adminForgotPassword,
  adminVerifyForgotPasswordOTP,
  adminResetPassword,
} = require("../controller/authController");

const { protect, adminOnly } = require("../middleware/authMiddleware");
const { handleAvatarUpload } = require("../middleware/uploadMiddleware");

// Registration
router.post("/register", registerUser);
router.post("/verify-registration-otp", verifyRegistrationOTP);
router.post("/resend-registration-otp", resendRegistrationOTP);

// Rider Login - No OTP
router.post("/login", login);
// Google Login
router.post("/google", googleLogin);
router.post("/google/complete-profile", googleCompleteProfile);

// Admin Login - OTP Required
router.post("/admin/login", adminLogin);
router.post("/admin/verify-login-otp", verifyAdminLoginOTP);

// Protected User Route
router.get("/me", protect, getMe);
router.post("/profile-picture", protect, handleAvatarUpload, uploadProfilePicture);
router.put("/profile-picture", protect, handleAvatarUpload, uploadProfilePicture);

// Forgot Password
router.post("/forgot-password", forgotPassword);
router.post("/verify-otp", verifyOtp);
router.post("/reset-password", resetPassword);

// Admin Forgot Password
router.post("/admin/forgot-password", adminForgotPassword);
router.post("/admin/verify-forgot-password-otp", adminVerifyForgotPasswordOTP);
router.post("/admin/reset-password", adminResetPassword);

// Admin Dashboard - Total Users & User Management
router.get("/admin/users/count", protect, adminOnly, getTotalUsers);
router.get("/admin/users", protect, adminOnly, getAllUsers);
router.patch("/admin/users/:id", protect, adminOnly, updateUserByAdmin);
router.delete("/admin/users/:id", protect, adminOnly, deleteUserByAdmin);


module.exports = router;

  