const express = require("express");
const router = express.Router();

const { uploadProfilePicture } = require("../controller/authController");
const { protect } = require("../middleware/authMiddleware");
const { handleAvatarUpload } = require("../middleware/uploadMiddleware");

// Authenticated profile image upload route (updates req.user._id only)
router.post(
  "/upload-profile-image",
  protect,
  handleAvatarUpload,
  uploadProfilePicture
);

module.exports = router;
