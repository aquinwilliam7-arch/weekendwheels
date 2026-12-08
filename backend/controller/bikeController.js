
const mongoose = require("mongoose");
const Bike = require("../models/Bike");

// GET ALL BIKES WITH FILTERS
const getAllBikes = async (req, res) => {
  try {
    const { featured, category, minPrice, maxPrice } = req.query;

    const filter = {};

    // FEATURED FILTER
    if (featured === "true") {
      filter.featured = true;
    }

    // CATEGORY FILTER
    if (category) {
      filter.category = category;
    }

    // PRICE RANGE FILTER
    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter = {};

      if (minPrice !== undefined) {
        const min = Number(minPrice);

        if (!Number.isFinite(min) || min < 0) {
          return res.status(400).json({
            success: false,
            message: "Invalid minimum price",
          });
        }

        priceFilter.$gte = min;
      }

      if (maxPrice !== undefined) {
        const max = Number(maxPrice);

        if (!Number.isFinite(max) || max < 0) {
          return res.status(400).json({
            success: false,
            message: "Invalid maximum price",
          });
        }

        priceFilter.$lte = max;
      }

      if (
        priceFilter.$gte !== undefined &&
        priceFilter.$lte !== undefined &&
        priceFilter.$gte > priceFilter.$lte
      ) {
        return res.status(400).json({
          success: false,
          message: "Minimum price cannot exceed maximum price",
        });
      }

      filter.price = priceFilter;
    }

    let query = Bike.find(filter).sort({ createdAt: -1 });

    // HOME PAGE: SHOW ONLY 3 FEATURED BIKES
    if (featured === "true") {
      query = query.limit(3);
    }

    const bikes = await query;

    res.status(200).json({
      success: true,
      count: bikes.length,
      bikes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch bikes",
      error: error.message,
    });
  }
};

// GET SINGLE BIKE DETAILS
const getBikeById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bike ID",
      });
    }

    const bike = await Bike.findById(req.params.id);

    if (!bike) {
      return res.status(404).json({
        success: false,
        message: "Bike not found",
      });
    }

    res.status(200).json({
      success: true,
      bike,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch bike details",
      error: error.message,
    });
  }
};

// FILTER BIKES BY CATEGORY
const getBikesByCategory = async (req, res) => {
  try {
    const bikes = await Bike.find({
      category: req.params.category,
    });

    res.status(200).json({
      success: true,
      count: bikes.length,
      bikes,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to filter bikes",
      error: error.message,
    });
  }
};

module.exports = {
  getAllBikes,
  getBikeById,
  getBikesByCategory,
};
