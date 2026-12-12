
const mongoose = require("mongoose");

const otpSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },

  otpHash: {
    type: String,
    required: true,
  },

  purpose: {
  type: String,
  enum: [
    "registration",
    "login",
    "forgot-password",
    "admin-forgot-password",
  ],
  required: true,
},

  expiresAt: {
    type: Date,
    required: true,
  },

  attempts: {
    type: Number,
    default: 0,
  },

  createdAt: {
    type: Date,
    default: Date.now,
    expires: 300,
  },
  
});

module.exports = mongoose.model("OTP", otpSchema);
