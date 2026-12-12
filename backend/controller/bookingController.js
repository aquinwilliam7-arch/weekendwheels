
const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const User = require("../models/User");
const Bike = require("../models/Bike");
const BikeAvailabilityBlock = require("../models/BikeAvailabilityBlock");
const {
  toLocalDayKey,
  findRentalConflicts,
  findConflictsForBlock,
} = require("../utils/availability");

// GET ALL BOOKINGS (Admin)
const getAllBookings = async (req, res) => {
  try {
    const bookings = await Booking.find()
      .populate("user", "fullName email phone")
      .populate("bike", "name category type price image")
      .populate("payment", "amount subtotalAmount gstAmount discountAmount couponCode status razorpayOrderId razorpayPaymentId")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get bookings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch bookings",
    });
  }
};

// GET TOTAL BOOKINGS (Admin Dashboard)
const getTotalBookings = async (req, res) => {
  try {
    const totalBookings = await Booking.countDocuments();

    res.status(200).json({
      success: true,
      totalBookings,
    });
  } catch (error) {
    console.error("Booking count error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to count bookings",
    });
  }
};

// GET LOGGED-IN USER BOOKINGS
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({ user: req.user._id })
      .populate("user", "fullName email phone drivingLicence")
      .populate("bike", "name category type price image")
      .populate(
        "payment",
        "receipt razorpayOrderId razorpayPaymentId subtotalAmount gstAmount discountAmount couponCode amount status paidAt pickupLocation"
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get user bookings error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch your bookings",
    });
  }
};

// GET TOTAL REVENUE (Admin Dashboard)
const getTotalRevenue = async (req, res) => {
  try {
    const result = await Booking.aggregate([
      {
        $match: {
          status: { $in: ["Confirmed", "Completed"] },
        },
      },
      {
        $group: {
          _id: null,
          totalRevenue: {
            $sum: "$totalAmount",
          },
        },
      },
    ]);

    const totalRevenue =
      result.length > 0 ? result[0].totalRevenue : 0;

    res.status(200).json({
      success: true,
      totalRevenue,
    });
  } catch (error) {
    console.error("Revenue calculation error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to calculate total revenue",
    });
  }
};

// UPDATE BOOKING STATUS (Admin)
const updateBookingStatus = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const { status, paymentStatus } = req.body || {};
    const booking = await Booking.findById(req.params.id);

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Order/Booking not found",
      });
    }

    if (status !== undefined) {
      if (!["Pending", "Confirmed", "Completed", "Cancelled"].includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid order status",
        });
      }
      booking.status = status;
    }

    if (paymentStatus !== undefined) {
      if (!["Pending", "Paid", "Failed", "Refunded"].includes(paymentStatus)) {
        return res.status(400).json({
          success: false,
          message: "Invalid payment status",
        });
      }
      booking.paymentStatus = paymentStatus;
    }

    await booking.save();

    const updated = await Booking.findById(booking._id)
      .populate("user", "fullName email phone")
      .populate("bike", "name category type price image")
      .populate("payment", "amount subtotalAmount gstAmount discountAmount couponCode status razorpayOrderId razorpayPaymentId");

    res.status(200).json({
      success: true,
      message: "Order updated successfully",
      booking: updated,
    });
  } catch (error) {
    console.error("Update booking error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update order",
    });
  }
};

// DELETE BOOKING (Admin)
const deleteBooking = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const deleted = await Booking.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Order/Booking not found",
      });
    }

    res.status(200).json({
      success: true,
      message: "Order deleted successfully",
    });
  } catch (error) {
    console.error("Delete booking error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete order",
    });
  }
};

// GET BOOKINGS FOR SPECIFIC USER (Admin)
const getUserBookingsForAdmin = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const userExists = await User.exists({ _id: userId });
    if (!userExists) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const bookings = await Booking.find({ user: userId })
      .populate("user", "fullName email phone drivingLicence")
      .populate("bike", "name category type price image")
      .populate(
        "payment",
        "amount subtotalAmount gstAmount discountAmount couponCode status razorpayOrderId razorpayPaymentId paidAt"
      )
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get user bookings for admin error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch user bookings",
    });
  }
};

// GET BOOKINGS FOR SPECIFIC BIKE (Admin Calendar)
const getBikeBookingsForAdmin = async (req, res) => {
  try {
    const { bikeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bikeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bike ID",
      });
    }

    const bikeExists = await Bike.exists({ _id: bikeId });
    if (!bikeExists) {
      return res.status(404).json({
        success: false,
        message: "Bike not found",
      });
    }

    const bookings = await Booking.find({ bike: bikeId })
      .populate(
        "user",
        "fullName email phone drivingLicence profileImage avatar role isEmailVerified"
      )
      .populate("createdByAdmin", "fullName email")
      .populate("bike", "name category type price image isAvailable featured")
      .populate(
        "payment",
        "receipt amount subtotalAmount gstAmount discountAmount couponCode status razorpayOrderId razorpayPaymentId paidAt pickupLocation"
      )
      .sort({ startDate: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: bookings.length,
      bookings,
    });
  } catch (error) {
    console.error("Get bike bookings for admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch bike bookings",
    });
  }
};

// GET SINGLE BOOKING DETAILS (Admin)
const getBookingByIdForAdmin = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking ID",
      });
    }

    const booking = await Booking.findById(bookingId)
      .populate(
        "user",
        "fullName email phone drivingLicence profileImage avatar role isEmailVerified createdAt"
      )
      .populate("createdByAdmin", "fullName email")
      .populate(
        "bike",
        "name category type price image description isAvailable featured"
      )
      .populate(
        "payment",
        "receipt amount subtotalAmount gstAmount discountAmount couponCode status razorpayOrderId razorpayPaymentId paidAt pickupLocation"
      );

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: "Booking not found",
      });
    }

    return res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    console.error("Get booking details for admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch booking details",
    });
  }
};

// CREATE MANUAL BOOKING (Admin)
const createManualBookingForAdmin = async (req, res) => {
  try {
    const {
      bikeId,
      customerId = null,
      customerName = "",
      phone = "",
      email = "",
      startDate,
      endDate,
      dailyPrice,
      totalAmount,
      paymentStatus = "Pending",
      paymentConfirmed = false,
      bookingStatus = "Confirmed",
      pickupLocation = "Ernakulam",
      adminNotes = "",
    } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(bikeId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid bike.",
      });
    }

    const bike = await Bike.findById(bikeId);
    if (!bike) {
      return res.status(404).json({
        success: false,
        message: "Selected bike was not found.",
      });
    }

    let linkedUser = null;
    if (customerId) {
      if (!mongoose.Types.ObjectId.isValid(customerId)) {
        return res.status(400).json({
          success: false,
          message: "Invalid customer account ID.",
        });
      }
      linkedUser = await User.findById(customerId).select("fullName email phone");
      if (!linkedUser) {
        return res.status(404).json({
          success: false,
          message: "Selected customer account was not found.",
        });
      }
    }

    const resolvedName = String(customerName || linkedUser?.fullName || "").trim();
    const resolvedPhone = String(phone || linkedUser?.phone || "").trim();
    const resolvedEmail = String(email || linkedUser?.email || "")
      .trim()
      .toLowerCase();

    if (!resolvedName || !resolvedPhone) {
      return res.status(400).json({
        success: false,
        message: "Customer name and phone number are required.",
      });
    }

    const start = new Date(`${String(startDate || "").slice(0, 10)}T00:00:00`);
    const end = new Date(`${String(endDate || "").slice(0, 10)}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Valid pickup and return dates are required.",
      });
    }
    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: "Return date must be after pickup date.",
      });
    }

    const totalDays = Math.max(
      1,
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
    );

    const allowedBookingStatuses = ["Pending", "Confirmed", "Completed", "Cancelled"];
    if (!allowedBookingStatuses.includes(bookingStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid booking status.",
      });
    }

    const allowedPaymentStatuses = ["Pending", "Paid", "Failed", "Refunded"];
    if (!allowedPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment status.",
      });
    }

    // Security & Payment rule: never mark manual booking as Paid without confirmation
    if (paymentStatus === "Paid" && !paymentConfirmed) {
      return res.status(400).json({
        success: false,
        message:
          "Please confirm that payment was actually received before marking a manual booking as Paid.",
      });
    }

    const resolvedDailyPrice =
      dailyPrice !== undefined && dailyPrice !== "" ? Number(dailyPrice) : bike.price;
    const computedTotal =
      totalAmount !== undefined && totalAmount !== ""
        ? Number(totalAmount)
        : resolvedDailyPrice * totalDays;

    if (!Number.isFinite(computedTotal) || computedTotal < 0) {
      return res.status(400).json({
        success: false,
        message: "Total rental amount must be a valid non-negative number.",
      });
    }

    if (bookingStatus !== "Cancelled") {
      const { conflictingBooking, conflictingBlock } = await findRentalConflicts({
        bikeIds: [bike._id],
        startDate: start,
        endDate: end,
      });

      if (conflictingBooking) {
        const bookedBy =
          conflictingBooking.user?.fullName ||
          conflictingBooking.guestCustomer?.fullName ||
          "another customer";
        return res.status(409).json({
          success: false,
          message: `Date conflict: ${bike.name} already has a ${conflictingBooking.status} booking for ${bookedBy} (${toLocalDayKey(
            conflictingBooking.startDate
          )} to ${toLocalDayKey(conflictingBooking.endDate)}).`,
        });
      }

      if (conflictingBlock) {
        return res.status(409).json({
          success: false,
          message: `Date conflict: ${bike.name} is blocked for ${conflictingBlock.reason} (${toLocalDayKey(
            conflictingBlock.startDate
          )} to ${toLocalDayKey(conflictingBlock.endDate)}).`,
        });
      }
    }

    const created = await Booking.create({
      user: linkedUser ? linkedUser._id : null,
      bookingType: "manual",
      guestCustomer: {
        fullName: resolvedName,
        phone: resolvedPhone,
        email: resolvedEmail,
      },
      createdByAdmin: req.user._id,
      adminNotes: String(adminNotes || "").trim(),
      bike: bike._id,
      startDate: start,
      endDate: end,
      totalDays,
      totalAmount: Math.round(computedTotal),
      pickupLocation: String(pickupLocation || "Ernakulam").trim(),
      status: bookingStatus,
      paymentStatus,
    });

    const populated = await Booking.findById(created._id)
      .populate(
        "user",
        "fullName email phone drivingLicence profileImage avatar role isEmailVerified"
      )
      .populate("createdByAdmin", "fullName email")
      .populate("bike", "name category type price image isAvailable featured");

    return res.status(201).json({
      success: true,
      message: "Manual booking created successfully.",
      booking: populated,
    });
  } catch (error) {
    console.error("Create manual booking error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to create manual booking.",
    });
  }
};

// GET DATE BLOCKS FOR BIKE (Admin)
const getBikeBlocksForAdmin = async (req, res) => {
  try {
    const { bikeId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(bikeId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid bike ID",
      });
    }

    const bikeExists = await Bike.exists({ _id: bikeId });
    if (!bikeExists) {
      return res.status(404).json({
        success: false,
        message: "Bike not found",
      });
    }

    const blocks = await BikeAvailabilityBlock.find({ bike: bikeId })
      .populate("bike", "name category type")
      .populate("createdBy", "fullName email")
      .sort({ startDate: 1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: blocks.length,
      blocks,
    });
  } catch (error) {
    console.error("Get bike blocks error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch blocked dates.",
    });
  }
};

// CREATE DATE BLOCK (Admin)
const createBikeBlockForAdmin = async (req, res) => {
  try {
    const bikeId = req.params.bikeId || req.body?.bikeId;
    const {
      startDate,
      endDate,
      reason,
      notes = "",
      resolveConflict = "",
    } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(bikeId)) {
      return res.status(400).json({
        success: false,
        message: "Please select a valid bike.",
      });
    }

    const bike = await Bike.findById(bikeId);
    if (!bike) {
      return res.status(404).json({
        success: false,
        message: "Bike not found.",
      });
    }

    if (!BikeAvailabilityBlock.BLOCK_REASONS.includes(reason)) {
      return res.status(400).json({
        success: false,
        message: `Reason must be one of: ${BikeAvailabilityBlock.BLOCK_REASONS.join(
          ", "
        )}.`,
      });
    }

    const start = new Date(`${String(startDate || "").slice(0, 10)}T00:00:00`);
    const end = new Date(`${String(endDate || "").slice(0, 10)}T00:00:00`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Valid start date and end date are required.",
      });
    }

    if (end < start) {
      return res.status(400).json({
        success: false,
        message: "End date must be on or after start date.",
      });
    }

    const { conflictingBookings, conflictingBlocks } = await findConflictsForBlock({
      bikeId: bike._id,
      startDate: start,
      endDate: end,
    });

    if (conflictingBlocks.length > 0) {
      return res.status(409).json({
        success: false,
        message: `Selected dates overlap with an existing block (${toLocalDayKey(
          conflictingBlocks[0].startDate
        )} to ${toLocalDayKey(conflictingBlocks[0].endDate)}: ${
          conflictingBlocks[0].reason
        }).`,
      });
    }

    if (conflictingBookings.length > 0) {
      if (resolveConflict === "cancel_conflicting") {
        const conflictIds = conflictingBookings.map((b) => b._id);
        await Booking.updateMany(
          { _id: { $in: conflictIds } },
          {
            $set: {
              status: "Cancelled",
              adminNotes: `Cancelled by admin when blocking dates (${reason})`,
            },
          }
        );
      } else {
        return res.status(409).json({
          success: false,
          code: "ACTIVE_BOOKINGS_CONFLICT",
          message: `Cannot block dates: ${conflictingBookings.length} active booking(s) exist in this range. Resolve or cancel conflicting booking(s) first.`,
          conflictingBookings: conflictingBookings.map((b) => ({
            _id: b._id,
            customerName:
              b.user?.fullName || b.guestCustomer?.fullName || "Customer",
            startDate: b.startDate,
            endDate: b.endDate,
            status: b.status,
          })),
        });
      }
    }

    const created = await BikeAvailabilityBlock.create({
      bike: bike._id,
      startDate: start,
      endDate: end,
      reason,
      notes: String(notes || "").trim(),
      createdBy: req.user._id,
    });

    const populated = await BikeAvailabilityBlock.findById(created._id)
      .populate("bike", "name category type")
      .populate("createdBy", "fullName email");

    return res.status(201).json({
      success: true,
      message: "Dates blocked successfully.",
      block: populated,
    });
  } catch (error) {
    console.error("Create bike block error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to block dates.",
    });
  }
};

// UPDATE DATE BLOCK (Admin)
const updateBikeBlockForAdmin = async (req, res) => {
  try {
    const { blockId } = req.params;
    const { startDate, endDate, reason, notes } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(blockId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid block ID.",
      });
    }

    const block = await BikeAvailabilityBlock.findById(blockId);
    if (!block) {
      return res.status(404).json({
        success: false,
        message: "Blocked date entry not found.",
      });
    }

    const nextStart = startDate
      ? new Date(`${String(startDate).slice(0, 10)}T00:00:00`)
      : block.startDate;
    const nextEnd = endDate
      ? new Date(`${String(endDate).slice(0, 10)}T00:00:00`)
      : block.endDate;

    if (Number.isNaN(nextStart.getTime()) || Number.isNaN(nextEnd.getTime())) {
      return res.status(400).json({
        success: false,
        message: "Valid start and end dates are required.",
      });
    }

    if (nextEnd < nextStart) {
      return res.status(400).json({
        success: false,
        message: "End date must be on or after start date.",
      });
    }

    if (reason !== undefined) {
      if (!BikeAvailabilityBlock.BLOCK_REASONS.includes(reason)) {
        return res.status(400).json({
          success: false,
          message: `Reason must be one of: ${BikeAvailabilityBlock.BLOCK_REASONS.join(
            ", "
          )}.`,
        });
      }
      block.reason = reason;
    }

    const { conflictingBookings, conflictingBlocks } = await findConflictsForBlock({
      bikeId: block.bike,
      startDate: nextStart,
      endDate: nextEnd,
      excludeBlockId: block._id,
    });

    if (conflictingBookings.length > 0 || conflictingBlocks.length > 0) {
      return res.status(409).json({
        success: false,
        message:
          "Updated dates conflict with an active booking or another date block.",
      });
    }

    block.startDate = nextStart;
    block.endDate = nextEnd;
    if (notes !== undefined) {
      block.notes = String(notes || "").trim();
    }

    await block.save();

    const populated = await BikeAvailabilityBlock.findById(block._id)
      .populate("bike", "name category type")
      .populate("createdBy", "fullName email");

    return res.status(200).json({
      success: true,
      message: "Blocked dates updated successfully.",
      block: populated,
    });
  } catch (error) {
    console.error("Update bike block error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update blocked dates.",
    });
  }
};

// DELETE / UNBLOCK DATES (Admin)
const deleteBikeBlockForAdmin = async (req, res) => {
  try {
    const { blockId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(blockId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid block ID.",
      });
    }

    const deleted = await BikeAvailabilityBlock.findByIdAndDelete(blockId);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Blocked date entry not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Dates unblocked successfully.",
    });
  } catch (error) {
    console.error("Delete bike block error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove blocked dates.",
    });
  }
};

module.exports = {
  getAllBookings,
  getTotalBookings,
  getMyBookings,
  getUserBookingsForAdmin,
  getBikeBookingsForAdmin,
  getBookingByIdForAdmin,
  createManualBookingForAdmin,
  getBikeBlocksForAdmin,
  createBikeBlockForAdmin,
  updateBikeBlockForAdmin,
  deleteBikeBlockForAdmin,
  getTotalRevenue,
  updateBookingStatus,
  deleteBooking,
};
