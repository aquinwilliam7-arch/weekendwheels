const express = require("express");
const router = express.Router();

const {
  validateCoupon,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  toggleCouponStatus,
  deleteCoupon,
} = require("../controller/couponController");

const { protect, adminOnly } = require("../middleware/authMiddleware");

// Public / Rider coupon validation
router.post("/validate", validateCoupon);

// Admin coupon CRUD
router.get("/", protect, adminOnly, getAllCoupons);
router.post("/", protect, adminOnly, createCoupon);
router.put("/:id", protect, adminOnly, updateCoupon);
router.patch("/:id/toggle", protect, adminOnly, toggleCouponStatus);
router.delete("/:id", protect, adminOnly, deleteCoupon);

module.exports = router;
