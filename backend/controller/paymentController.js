const mongoose = require("mongoose");
const Bike = require("../models/Bike");
const Booking = require("../models/Booking");
const Payment = require("../models/Payment");
const Coupon = require("../models/Coupon");
const { resolveValidCoupon } = require("../controller/couponController");
const {
  toLocalDayKey,
  findRentalConflicts,
} = require("../utils/availability");
const {
  getRazorpayConfig,
  getRazorpayClient,
  verifyRazorpaySignature,
  verifyWebhookSignature,
} = require("../utils/razorpay");

const GST_RATE = 0.18;

function parseRentalDates(startDateInput, endDateInput) {
  const start = new Date(`${String(startDateInput).slice(0, 10)}T00:00:00`);
  const end = new Date(`${String(endDateInput).slice(0, 10)}T00:00:00`);

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    const error = new Error("Please provide valid pickup and return dates.");
    error.statusCode = 400;
    throw error;
  }

  if (end <= start) {
    const error = new Error("Return date must be after pickup date.");
    error.statusCode = 400;
    throw error;
  }

  const totalDays = Math.max(
    1,
    Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
  );

  return { start, end, totalDays };
}

async function calculatePricing({ bikes, totalDays, couponCode }) {
  const subtotalAmount = bikes.reduce(
    (sum, bike) => sum + bike.price * totalDays,
    0
  );
  const gstAmount = Math.round(subtotalAmount * GST_RATE);

  const normalizedCoupon = couponCode
    ? String(couponCode).trim().toUpperCase()
    : "";
  let discountAmount = 0;
  let appliedCoupon = null;

  if (normalizedCoupon) {
    const couponResult = await resolveValidCoupon(normalizedCoupon, subtotalAmount);
    if (couponResult.valid) {
      discountAmount = couponResult.discountAmount;
      appliedCoupon = couponResult.coupon.code;
    }
  }

  const grandTotal = Math.max(1, subtotalAmount + gstAmount - discountAmount);

  let allocatedTotal = 0;
  const items = bikes.map((bike, index) => {
    const lineSubtotal = bike.price * totalDays;
    let lineTotal;

    if (index === bikes.length - 1) {
      lineTotal = Math.max(0, grandTotal - allocatedTotal);
    } else {
      const ratio = subtotalAmount > 0 ? lineSubtotal / subtotalAmount : 0;
      lineTotal = Math.round(grandTotal * ratio);
      allocatedTotal += lineTotal;
    }

    return {
      bike: bike._id,
      name: bike.name,
      dailyRate: bike.price,
      lineSubtotal,
      lineTotal,
    };
  });

  return {
    items,
    subtotalAmount,
    gstAmount,
    discountAmount,
    couponCode: appliedCoupon,
    grandTotal,
    amountInPaise: grandTotal * 100,
  };
}

async function createConfirmedBookingsForPayment(payment, paymentId) {
  if (payment.bookings && payment.bookings.length > 0) {
    return Booking.find({ _id: { $in: payment.bookings } })
      .populate("bike", "name category type price image")
      .sort({ createdAt: -1 });
  }

  const { conflictingBooking, conflictingBlock } = await findRentalConflicts({
    bikeIds: payment.bikes.map((item) => item.bike),
    startDate: payment.startDate,
    endDate: payment.endDate,
  });
  if (conflictingBooking) {
    const bikeLabel = conflictingBooking.bike?.name || "Selected bike";
    const err = new Error(
      `${bikeLabel} is already booked from ${toLocalDayKey(
        conflictingBooking.startDate
      )} to ${toLocalDayKey(conflictingBooking.endDate)}. Please select other dates.`
    );
    err.statusCode = 409;
    throw err;
  }
  if (conflictingBlock) {
    const bikeLabel = conflictingBlock.bike?.name || "Selected bike";
    const err = new Error(
      `${bikeLabel} is blocked (${conflictingBlock.reason}) from ${toLocalDayKey(
        conflictingBlock.startDate
      )} to ${toLocalDayKey(conflictingBlock.endDate)}. Please select other dates.`
    );
    err.statusCode = 409;
    throw err;
  }

  const bookingsToCreate = payment.bikes.map((item) => ({
    user: payment.user,
    bike: item.bike,
    startDate: payment.startDate,
    endDate: payment.endDate,
    totalDays: payment.totalDays,
    totalAmount: item.lineTotal,
    pickupLocation: payment.pickupLocation,
    status: "Confirmed",
    payment: payment._id,
    paymentStatus: "Paid",
    razorpayOrderId: payment.razorpayOrderId,
    razorpayPaymentId: paymentId,
  }));

  const createdBookings = await Booking.insertMany(bookingsToCreate);
  payment.bookings = createdBookings.map((booking) => booking._id);

  if (payment.couponCode) {
    await Coupon.updateOne(
      { code: payment.couponCode },
      { $inc: { usedCount: 1 } }
    );
  }

  return Booking.find({ _id: { $in: payment.bookings } })
    .populate("bike", "name category type price image")
    .sort({ createdAt: -1 });
}

// POST /api/payments/create-order
const createOrder = async (req, res) => {
  try {
    const {
      bikeIds,
      startDate,
      endDate,
      pickupLocation = "Ernakulam",
      couponCode = "",
    } = req.body;

    if (!Array.isArray(bikeIds) || bikeIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Select at least one bike before creating a payment order.",
      });
    }

    const uniqueBikeIds = [
      ...new Set(bikeIds.map((id) => String(id).trim())),
    ].filter((id) => mongoose.Types.ObjectId.isValid(id));

    if (uniqueBikeIds.length === 0 || uniqueBikeIds.length !== bikeIds.length) {
      return res.status(400).json({
        success: false,
        message: "One or more selected bikes are invalid.",
      });
    }

    const { start, end, totalDays } = parseRentalDates(startDate, endDate);

    const bikes = await Bike.find({ _id: { $in: uniqueBikeIds } });

    if (bikes.length !== uniqueBikeIds.length) {
      return res.status(404).json({
        success: false,
        message: "One or more selected bikes were not found.",
      });
    }

    const unavailableBike = bikes.find((bike) => !bike.isAvailable);
    if (unavailableBike) {
      return res.status(409).json({
        success: false,
        message: `${unavailableBike.name} is currently unavailable.`,
      });
    }

    const { conflictingBooking, conflictingBlock } = await findRentalConflicts({
      bikeIds: uniqueBikeIds,
      startDate: start,
      endDate: end,
    });
    if (conflictingBooking) {
      const bikeName = conflictingBooking.bike?.name || "Selected bike";
      return res.status(409).json({
        success: false,
        message: `${bikeName} is already booked from ${toLocalDayKey(
          conflictingBooking.startDate
        )} to ${toLocalDayKey(conflictingBooking.endDate)}. Please choose different dates.`,
      });
    }
    if (conflictingBlock) {
      const bikeName = conflictingBlock.bike?.name || "Selected bike";
      return res.status(409).json({
        success: false,
        message: `${bikeName} is unavailable from ${toLocalDayKey(
          conflictingBlock.startDate
        )} to ${toLocalDayKey(conflictingBlock.endDate)} (${conflictingBlock.reason}).`,
      });
    }

    const pricing = await calculatePricing({ bikes, totalDays, couponCode });

    if (pricing.amountInPaise < 100) {
      return res.status(400).json({
        success: false,
        message: "Order total must be at least ₹1.",
      });
    }

    const { keyId } = getRazorpayConfig();
    const razorpay = getRazorpayClient();

    const receipt = `ww_${Date.now()}_${String(req.user._id).slice(-6)}`;
    const trimmedLocation = String(pickupLocation || "Ernakulam").trim();

    const order = await razorpay.orders.create({
      amount: pricing.amountInPaise,
      currency: "INR",
      receipt,
      notes: {
        userId: String(req.user._id),
        pickupLocation: trimmedLocation,
        totalDays: String(totalDays),
        bikeCount: String(bikes.length),
      },
    });

    await Payment.create({
      user: req.user._id,
      bikes: pricing.items,
      pickupLocation: trimmedLocation,
      startDate: start,
      endDate: end,
      totalDays,
      subtotalAmount: pricing.subtotalAmount,
      gstAmount: pricing.gstAmount,
      discountAmount: pricing.discountAmount,
      couponCode: pricing.couponCode,
      amount: pricing.grandTotal,
      amountInPaise: pricing.amountInPaise,
      currency: order.currency || "INR",
      receipt,
      razorpayOrderId: order.id,
      status: "created",
    });

    return res.status(201).json({
      success: true,
      keyId,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt,
      },
      breakdown: {
        totalDays,
        pickupLocation: trimmedLocation,
        subtotalAmount: pricing.subtotalAmount,
        gstAmount: pricing.gstAmount,
        discountAmount: pricing.discountAmount,
        couponCode: pricing.couponCode,
        grandTotal: pricing.grandTotal,
      },
    });
  } catch (error) {
    console.error("Razorpay create order error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message:
        error.error?.description ||
        error.message ||
        "Failed to create Razorpay order.",
    });
  }
};

// POST /api/payments/verify
const verifyPayment = async (req, res) => {
  try {
    const {
      razorpay_order_id: orderId,
      razorpay_payment_id: paymentId,
      razorpay_signature: signature,
    } = req.body;

    if (!orderId || !paymentId || !signature) {
      return res.status(400).json({
        success: false,
        message: "Missing Razorpay payment verification details.",
      });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: orderId,
      user: req.user._id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found.",
      });
    }

    const { keySecret } = getRazorpayConfig();
    const isValid = verifyRazorpaySignature({
      orderId,
      paymentId,
      signature,
      keySecret,
    });

    if (!isValid) {
      if (payment.status !== "paid") {
        payment.status = "failed";
        payment.failureReason = "Invalid Razorpay signature";
        await payment.save();
      }

      return res.status(400).json({
        success: false,
        message: "Payment verification failed: invalid signature.",
      });
    }

    if (payment.status === "paid" && payment.bookings.length > 0) {
      const existingBookings = await Booking.find({
        _id: { $in: payment.bookings },
      }).populate("bike", "name category type price image");

      return res.status(200).json({
        success: true,
        message: "Payment already verified and booking confirmed.",
        payment,
        bookings: existingBookings,
      });
    }

    const bookings = await createConfirmedBookingsForPayment(payment, paymentId);
    payment.razorpayPaymentId = paymentId;
    payment.razorpaySignature = signature;
    payment.status = "paid";
    payment.failureReason = null;
    payment.paidAt = payment.paidAt || new Date();
    await payment.save();

    return res.status(200).json({
      success: true,
      message: "Payment verified and booking confirmed!",
      payment,
      bookings,
    });
  } catch (error) {
    console.error("Razorpay verify payment error:", error);
    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.message || "Failed to verify Razorpay payment.",
    });
  }
};

// POST /api/payments/failure
const recordPaymentFailure = async (req, res) => {
  try {
    const { razorpay_order_id: orderId, reason } = req.body;

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required.",
      });
    }

    const payment = await Payment.findOne({
      razorpayOrderId: orderId,
      user: req.user._id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found.",
      });
    }

    if (payment.status !== "paid") {
      payment.status = "failed";
      payment.failureReason = reason
        ? String(reason).slice(0, 300)
        : "Payment was not completed.";
      await payment.save();
    }

    return res.status(200).json({
      success: true,
      message: "Payment failure recorded.",
    });
  } catch (error) {
    console.error("Record payment failure error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to record payment status.",
    });
  }
};

// GET /api/payments/my
const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate({
        path: "bookings",
        populate: { path: "bike", select: "name category type price image" },
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: payments.length,
      payments,
    });
  } catch (error) {
    console.error("Get my payments error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment history.",
    });
  }
};

// POST /api/payments/webhook
const handleWebhook = async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return res.status(503).json({
        success: false,
        message: "Razorpay webhook secret is not configured.",
      });
    }

    const signature = req.headers["x-razorpay-signature"];
    const isValid = verifyWebhookSignature({
      rawBody: req.rawBody,
      signature,
      webhookSecret,
    });

    if (!isValid) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature.",
      });
    }

    const event = req.body?.event;
    const paymentEntity = req.body?.payload?.payment?.entity;
    const orderId = paymentEntity?.order_id;

    if (!orderId) {
      return res.status(200).json({ received: true });
    }

    const payment = await Payment.findOne({ razorpayOrderId: orderId });
    if (!payment) {
      return res.status(200).json({ received: true });
    }

    if (event === "payment.captured" && payment.status !== "paid") {
      await createConfirmedBookingsForPayment(payment, paymentEntity.id);
      payment.razorpayPaymentId = paymentEntity.id;
      payment.status = "paid";
      payment.failureReason = null;
      payment.paidAt = new Date();
      await payment.save();
    } else if (event === "payment.failed" && payment.status !== "paid") {
      payment.status = "failed";
      payment.failureReason =
        paymentEntity.error_description || "Payment failed via webhook";
      await payment.save();
    }

    return res.status(200).json({ received: true });
  } catch (error) {
    console.error("Razorpay webhook error:", error);
    return res.status(500).json({
      success: false,
      message: "Webhook processing failed.",
    });
  }
};

module.exports = {
  createOrder,
  verifyPayment,
  recordPaymentFailure,
  getMyPayments,
  handleWebhook,
};
