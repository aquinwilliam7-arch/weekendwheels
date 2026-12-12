
const mongoose = require("mongoose");
const Bike = require("../models/Bike");
const Booking = require("../models/Booking");

// GET ALL BIKES WITH FILTERS
const getAllBikes = async (req, res) => {
  try {
    const { featured, category, minPrice, maxPrice, search } = req.query;

    const filter = {};

    // FEATURED FILTER
    if (featured === "true") {
      filter.featured = true;
    }

    // CATEGORY FILTER
    if (category) {
      filter.category = category;
    }

    // SEARCH FILTER
    if (search && String(search).trim()) {
      const escaped = String(search)
        .trim()
        .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [
        { name: regex },
        { type: regex },
        { category: regex },
        { description: regex },
      ];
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

    let bikes = await Bike.find(filter)
      .sort({ createdAt: -1 })
      .limit(featured === "true" ? 3 : 0);

    // HOME PAGE FALLBACK: If fewer than 3 featured bikes exist, fill up to 3 from fleet
    if (featured === "true" && bikes.length < 3) {
      const fallbackFilter = { ...filter };
      delete fallbackFilter.featured;
      if (bikes.length > 0) {
        fallbackFilter._id = { $nin: bikes.map((b) => b._id) };
      }

      const fallbackBikes = await Bike.find(fallbackFilter)
        .sort({ isAvailable: -1, createdAt: -1 })
        .limit(3 - bikes.length);

      bikes = [...bikes, ...fallbackBikes];
    }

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

// GET ALL BIKES (ADMIN)
const getAllBikesForAdmin = async (req, res) => {
  try {
    const bikes = await Bike.find().sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: bikes.length,
      bikes,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch bikes",
      error: error.message,
    });
  }
};

// GET SINGLE BIKE DETAILS + BOOKING STATS (ADMIN)
const getBikeDetailsForAdmin = async (req, res) => {
  try {
    const { bikeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bikeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bike ID",
      });
    }

    const bike = await Bike.findById(bikeId);
    if (!bike) {
      return res.status(404).json({
        success: false,
        message: "Bike not found",
      });
    }

    const todayStart = new Date();
    todayStart.setHours(0, 0, 0, 0);

    const [totalBookings, completedBookings, upcomingBookings] =
      await Promise.all([
        Booking.countDocuments({ bike: bikeId }),
        Booking.countDocuments({ bike: bikeId, status: "Completed" }),
        Booking.countDocuments({
          bike: bikeId,
          status: { $in: ["Pending", "Confirmed"] },
          paymentStatus: { $nin: ["Failed", "Refunded"] },
          endDate: { $gte: todayStart },
        }),
      ]);

    return res.status(200).json({
      success: true,
      bike,
      stats: {
        totalBookings,
        upcomingBookings,
        completedBookings,
      },
    });
  } catch (error) {
    console.error("Admin get bike details error:", error);
    return res.status(500).json({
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

// CREATE BIKE (ADMIN)
const createBike = async (req, res) => {
  try {
    const {
      name,
      type,
      category,
      price,
      image,
      description = "",
      featured = false,
      isAvailable = true,
    } = req.body || {};

    if (!name || !type || !category || price === undefined || !image) {
      return res.status(400).json({
        success: false,
        message: "Name, type, category, price, and image are required.",
      });
    }

    const numericPrice = Number(price);
    if (!Number.isFinite(numericPrice) || numericPrice < 0) {
      return res.status(400).json({
        success: false,
        message: "Price must be a valid positive number.",
      });
    }

    const bike = await Bike.create({
      name: String(name).trim(),
      type: String(type).trim(),
      category: String(category).trim(),
      price: numericPrice,
      image: String(image).trim(),
      description: String(description || "").trim(),
      featured: Boolean(featured),
      isAvailable: Boolean(isAvailable),
    });

    res.status(201).json({
      success: true,
      message: "Vehicle created successfully.",
      bike,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create vehicle",
      error: error.message,
    });
  }
};

// UPDATE BIKE (ADMIN)
const updateBike = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bike ID",
      });
    }

    const {
      name,
      type,
      category,
      price,
      image,
      description,
      featured,
      isAvailable,
    } = req.body || {};

    const bike = await Bike.findById(req.params.id);
    if (!bike) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    if (name !== undefined) bike.name = String(name).trim();
    if (type !== undefined) bike.type = String(type).trim();
    if (category !== undefined) bike.category = String(category).trim();
    if (price !== undefined) {
      const numericPrice = Number(price);
      if (!Number.isFinite(numericPrice) || numericPrice < 0) {
        return res.status(400).json({
          success: false,
          message: "Price must be a valid positive number.",
        });
      }
      bike.price = numericPrice;
    }
    if (image !== undefined) bike.image = String(image).trim();
    if (description !== undefined) bike.description = String(description).trim();
    if (featured !== undefined) bike.featured = Boolean(featured);
    if (isAvailable !== undefined) bike.isAvailable = Boolean(isAvailable);

    await bike.save();

    res.status(200).json({
      success: true,
      message: "Vehicle updated successfully.",
      bike,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to update vehicle",
      error: error.message,
    });
  }
};

// TOGGLE BIKE AVAILABILITY (ADMIN)
const toggleBikeAvailability = async (req, res) => {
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
        message: "Vehicle not found",
      });
    }

    bike.isAvailable = !bike.isAvailable;
    await bike.save();

    res.status(200).json({
      success: true,
      message: `Vehicle marked as ${bike.isAvailable ? "available" : "unavailable"}.`,
      bike,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to toggle vehicle availability",
      error: error.message,
    });
  }
};

// DELETE BIKE (ADMIN)
const deleteBike = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bike ID",
      });
    }

    const bike = await Bike.findByIdAndDelete(req.params.id);
    if (!bike) {
      return res.status(404).json({
        success: false,
        message: "Vehicle not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Vehicle deleted successfully.",
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to delete vehicle",
      error: error.message,
    });
  }
};

module.exports = {
  getAllBikes,
  getAllBikesForAdmin,
  getBikeById,
  getBikeDetailsForAdmin,
  getBikesByCategory,
  createBike,
  updateBike,
  toggleBikeAvailability,
  deleteBike,
};
