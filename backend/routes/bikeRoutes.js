
const express = require("express");
const router = express.Router();

const {
  getAllBikes,
  getBikeById,
  getBikesByCategory,
} = require("../controller/bikeController");

// GET ALL BIKES
router.get("/", getAllBikes);

// GET BIKES BY CATEGORY
router.get("/category/:category", getBikesByCategory);

// GET SINGLE BIKE DETAILS
router.get("/:id", getBikeById);

module.exports = router;
