
const express = require("express");
const router = express.Router();

const {
  getAllBookings,
  getTotalBookings,
  getMyBookings,
  getTotalRevenue,
  updateBookingStatus,
  deleteBooking,
} = require("../controller/bookingController");

const { protect, adminOnly } = require("../middleware/authMiddleware");

// Get logged-in user's bookings
router.get("/my", protect, getMyBookings);

// Get all bookings (Admin)
router.get("/", protect, adminOnly, getAllBookings);

// Get total bookings (Admin Dashboard)
router.get("/count", protect, adminOnly, getTotalBookings);

// Get total revenue (Admin Dashboard)
router.get("/revenue", protect, adminOnly, getTotalRevenue);

// Update / Delete booking (Admin Order Management)
router.patch("/:id/status", protect, adminOnly, updateBookingStatus);
router.delete("/:id", protect, adminOnly, deleteBooking);

module.exports = router;
