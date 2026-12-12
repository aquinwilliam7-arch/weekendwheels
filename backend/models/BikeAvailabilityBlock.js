const mongoose = require("mongoose");

const BLOCK_REASONS = [
  "Bike maintenance",
  "Bike repair",
  "Personal use",
  "Other",
];

const bikeAvailabilityBlockSchema = new mongoose.Schema(
  {
    bike: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Bike",
      required: true,
      index: true,
    },

    startDate: {
      type: Date,
      required: true,
    },

    endDate: {
      type: Date,
      required: true,
    },

    reason: {
      type: String,
      enum: BLOCK_REASONS,
      required: true,
    },

    notes: {
      type: String,
      default: "",
      trim: true,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

bikeAvailabilityBlockSchema.statics.BLOCK_REASONS = BLOCK_REASONS;

module.exports = mongoose.model(
  "BikeAvailabilityBlock",
  bikeAvailabilityBlockSchema
);
