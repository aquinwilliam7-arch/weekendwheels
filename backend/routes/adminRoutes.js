const express = require("express");
const router = express.Router();

const {
  getCustomersForAdmin,
  getUserByIdForAdmin,
} = require("../controller/authController");
const {
  getAllBikesForAdmin,
  getBikeDetailsForAdmin,
} = require("../controller/bikeController");
const {
  getUserBookingsForAdmin,
  getBikeBookingsForAdmin,
  getBookingByIdForAdmin,
  createManualBookingForAdmin,
  getBikeBlocksForAdmin,
  createBikeBlockForAdmin,
  updateBikeBlockForAdmin,
  deleteBikeBlockForAdmin,
} = require("../controller/bookingController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// Admin User Details & Booking History
router.get("/customers", protect, adminOnly, getCustomersForAdmin);
router.get("/users/:userId", protect, adminOnly, getUserByIdForAdmin);
router.get("/users/:userId/bookings", protect, adminOnly, getUserBookingsForAdmin);

// Admin Bike Details, Dynamic Calendar Bookings & Date Blocks
router.get("/bikes", protect, adminOnly, getAllBikesForAdmin);
router.get("/bikes/:bikeId", protect, adminOnly, getBikeDetailsForAdmin);
router.get("/bikes/:bikeId/bookings", protect, adminOnly, getBikeBookingsForAdmin);
router.post(
  "/bikes/:bikeId/manual-bookings",
  protect,
  adminOnly,
  createManualBookingForAdmin
);
router.get("/bikes/:bikeId/blocks", protect, adminOnly, getBikeBlocksForAdmin);
router.post("/bikes/:bikeId/blocks", protect, adminOnly, createBikeBlockForAdmin);

// Admin Bookings & Blocks CRUD
router.get("/bookings/:bookingId", protect, adminOnly, getBookingByIdForAdmin);
router.post("/manual-bookings", protect, adminOnly, createManualBookingForAdmin);
router.post("/blocks", protect, adminOnly, createBikeBlockForAdmin);
router.patch("/blocks/:blockId", protect, adminOnly, updateBikeBlockForAdmin);
router.delete("/blocks/:blockId", protect, adminOnly, deleteBikeBlockForAdmin);

module.exports = router;
