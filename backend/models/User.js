
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    // User Information
    fullName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    dob: {
      type: Date,
      required: true,
    },

    drivingLicence: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    // Password
    password: {
      type: String,
      required: false,
      default: null,
    },

    // Email Verification
    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    // Rider Information
    studentRider: {
      type: Boolean,
      default: false,
    },

    role: {
      type: String,
      enum: ["rider", "admin"],
      default: "rider",
    },

    // Forgot Password - OTP Verification
    resetOtp: {
      type: String,
      default: null,
    },

    resetOtpExpires: {
      type: Date,
      default: null,
    },

    resetOtpAttempts: {
      type: Number,
      default: 0,
    },

    resetOtpVerified: {
      type: Boolean,
      default: false,
    },

    // Password Reset Token
    resetTokenHash: {
      type: String,
      default: null,
    },

    resetTokenExpires: {
      type: Date,
      default: null,
    },

    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },

    profileImage: {
      type: String,
      default: null,
    },

    profileImagePublicId: {
      type: String,
      default: null,
      select: false,
    },

    avatar: {
      type: String,
      default: null,
    },

    avatarPublicId: {
      type: String,
      default: null,
      select: false,
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("User", userSchema);
