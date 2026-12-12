const mongoose = require("mongoose");
const Coupon = require("../models/Coupon");

function computeCouponDiscount(coupon, subtotalAmount) {
  const subtotal = Math.max(0, Number(subtotalAmount) || 0);
  let discount = 0;

  if (coupon.discountType === "fixed") {
    discount = Math.min(subtotal, Math.round(coupon.discountValue));
  } else {
    discount = Math.round((subtotal * coupon.discountValue) / 100);
    if (
      coupon.maxDiscountAmount !== null &&
      coupon.maxDiscountAmount !== undefined &&
      coupon.maxDiscountAmount > 0
    ) {
      discount = Math.min(discount, Math.round(coupon.maxDiscountAmount));
    }
  }

  return Math.max(0, Math.min(subtotal, discount));
}

async function resolveValidCoupon(rawCode, subtotalAmount) {
  const normalizedCode = String(rawCode || "").trim().toUpperCase();
  if (!normalizedCode) {
    return { valid: false, message: "Please enter a coupon code." };
  }

  const coupon = await Coupon.findOne({ code: normalizedCode });

  // Built-in fallback for default WEEKEND5 code if not created in DB yet
  if (!coupon) {
    if (normalizedCode === "WEEKEND5") {
      const fallback = {
        code: "WEEKEND5",
        description: "5% off rental charges",
        discountType: "percentage",
        discountValue: 5,
        minOrderAmount: 0,
        maxDiscountAmount: null,
      };
      return {
        valid: true,
        coupon: fallback,
        discountAmount: computeCouponDiscount(fallback, subtotalAmount),
      };
    }

    return { valid: false, message: "Invalid coupon code." };
  }

  if (!coupon.isActive) {
    return { valid: false, message: "This coupon is currently inactive." };
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
    return { valid: false, message: "This coupon has expired." };
  }

  if (
    coupon.usageLimit !== null &&
    coupon.usageLimit !== undefined &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    return { valid: false, message: "This coupon has reached its usage limit." };
  }

  const subtotal = Number(subtotalAmount) || 0;
  if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      message: `Minimum rental subtotal of ₹${coupon.minOrderAmount.toLocaleString(
        "en-IN"
      )} required for this coupon.`,
    };
  }

  return {
    valid: true,
    coupon,
    discountAmount: computeCouponDiscount(coupon, subtotal),
  };
}

// POST /api/coupons/validate (Public / Rider)
const validateCoupon = async (req, res) => {
  try {
    const { code, subtotal = 0 } = req.body || {};
    const result = await resolveValidCoupon(code, subtotal);

    if (!result.valid) {
      return res.status(400).json({
        success: false,
        message: result.message,
      });
    }

    return res.status(200).json({
      success: true,
      coupon: {
        code: result.coupon.code,
        description: result.coupon.description,
        discountType: result.coupon.discountType,
        discountValue: result.coupon.discountValue,
        minOrderAmount: result.coupon.minOrderAmount || 0,
        maxDiscountAmount: result.coupon.maxDiscountAmount || null,
        discountAmount: result.discountAmount,
      },
    });
  } catch (error) {
    console.error("Validate coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to validate coupon.",
    });
  }
};

// GET /api/coupons (Admin)
const getAllCoupons = async (req, res) => {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      count: coupons.length,
      coupons,
    });
  } catch (error) {
    console.error("Get coupons error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch coupons.",
    });
  }
};

// POST /api/coupons (Admin)
const createCoupon = async (req, res) => {
  try {
    const {
      code,
      description = "",
      discountType = "percentage",
      discountValue,
      minOrderAmount = 0,
      maxDiscountAmount = null,
      usageLimit = null,
      expiresAt = null,
      isActive = true,
    } = req.body || {};

    const normalizedCode = String(code || "").trim().toUpperCase();
    if (!normalizedCode) {
      return res.status(400).json({
        success: false,
        message: "Coupon code is required.",
      });
    }

    const numericDiscount = Number(discountValue);
    if (!Number.isFinite(numericDiscount) || numericDiscount <= 0) {
      return res.status(400).json({
        success: false,
        message: "Discount value must be greater than 0.",
      });
    }

    if (discountType === "percentage" && numericDiscount > 100) {
      return res.status(400).json({
        success: false,
        message: "Percentage discount cannot exceed 100%.",
      });
    }

    const existing = await Coupon.findOne({ code: normalizedCode });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "A coupon with this code already exists.",
      });
    }

    const coupon = await Coupon.create({
      code: normalizedCode,
      description: String(description || "").trim(),
      discountType: discountType === "fixed" ? "fixed" : "percentage",
      discountValue: numericDiscount,
      minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
      maxDiscountAmount:
        maxDiscountAmount !== null && maxDiscountAmount !== ""
          ? Math.max(0, Number(maxDiscountAmount))
          : null,
      usageLimit:
        usageLimit !== null && usageLimit !== ""
          ? Math.max(1, Math.floor(Number(usageLimit)))
          : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive: Boolean(isActive),
    });

    return res.status(201).json({
      success: true,
      message: "Coupon created successfully.",
      coupon,
    });
  } catch (error) {
    console.error("Create coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create coupon.",
    });
  }
};

// PUT /api/coupons/:id (Admin)
const updateCoupon = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon ID.",
      });
    }

    const {
      code,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      usageLimit,
      expiresAt,
      isActive,
    } = req.body || {};

    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
    }

    if (code !== undefined) {
      const normalizedCode = String(code).trim().toUpperCase();
      if (!normalizedCode) {
        return res.status(400).json({
          success: false,
          message: "Coupon code cannot be empty.",
        });
      }
      const duplicate = await Coupon.findOne({
        code: normalizedCode,
        _id: { $ne: coupon._id },
      });
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: "Another coupon already uses this code.",
        });
      }
      coupon.code = normalizedCode;
    }

    if (description !== undefined) {
      coupon.description = String(description).trim();
    }

    if (discountType !== undefined) {
      coupon.discountType = discountType === "fixed" ? "fixed" : "percentage";
    }

    if (discountValue !== undefined) {
      const numericDiscount = Number(discountValue);
      if (!Number.isFinite(numericDiscount) || numericDiscount <= 0) {
        return res.status(400).json({
          success: false,
          message: "Discount value must be greater than 0.",
        });
      }
      if (coupon.discountType === "percentage" && numericDiscount > 100) {
        return res.status(400).json({
          success: false,
          message: "Percentage discount cannot exceed 100%.",
        });
      }
      coupon.discountValue = numericDiscount;
    }

    if (minOrderAmount !== undefined) {
      coupon.minOrderAmount = Math.max(0, Number(minOrderAmount) || 0);
    }

    if (maxDiscountAmount !== undefined) {
      coupon.maxDiscountAmount =
        maxDiscountAmount !== null && maxDiscountAmount !== ""
          ? Math.max(0, Number(maxDiscountAmount))
          : null;
    }

    if (usageLimit !== undefined) {
      coupon.usageLimit =
        usageLimit !== null && usageLimit !== ""
          ? Math.max(1, Math.floor(Number(usageLimit)))
          : null;
    }

    if (expiresAt !== undefined) {
      coupon.expiresAt = expiresAt ? new Date(expiresAt) : null;
    }

    if (isActive !== undefined) {
      coupon.isActive = Boolean(isActive);
    }

    await coupon.save();

    return res.status(200).json({
      success: true,
      message: "Coupon updated successfully.",
      coupon,
    });
  } catch (error) {
    console.error("Update coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update coupon.",
    });
  }
};

// PATCH /api/coupons/:id/toggle (Admin)
const toggleCouponStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon ID.",
      });
    }

    const coupon = await Coupon.findById(req.params.id);
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
    }

    coupon.isActive = !coupon.isActive;
    await coupon.save();

    return res.status(200).json({
      success: true,
      message: `Coupon ${coupon.isActive ? "activated" : "deactivated"}.`,
      coupon,
    });
  } catch (error) {
    console.error("Toggle coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to toggle coupon status.",
    });
  }
};

// DELETE /api/coupons/:id (Admin)
const deleteCoupon = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid coupon ID.",
      });
    }

    const coupon = await Coupon.findByIdAndDelete(req.params.id);
    if (!coupon) {
      return res.status(404).json({
        success: false,
        message: "Coupon not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Coupon deleted successfully.",
    });
  } catch (error) {
    console.error("Delete coupon error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete coupon.",
    });
  }
};

module.exports = {
  resolveValidCoupon,
  validateCoupon,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  toggleCouponStatus,
  deleteCoupon,
};
