
const express = require("express");
const router = express.Router();

const {
  getAllBikes,
  getBikeById,
  getBikesByCategory,
  createBike,
  updateBike,
  toggleBikeAvailability,
  deleteBike,
} = require("../controller/bikeController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

// GET ALL BIKES
router.get("/", getAllBikes);

// GET BIKES BY CATEGORY
router.get("/category/:category", getBikesByCategory);

// GET SINGLE BIKE DETAILS
router.get("/:id", getBikeById);

// ADMIN VEHICLE MANAGEMENT
router.post("/", protect, adminOnly, createBike);
router.put("/:id", protect, adminOnly, updateBike);
router.patch("/:id/availability", protect, adminOnly, toggleBikeAvailability);
router.delete("/:id", protect, adminOnly, deleteBike);

module.exports = router;
