
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");

const User = require("../models/User");
const OTP = require("../models/OTP");
const sendEmail = require("../utils/sendEmail");

// ------------------------------------------
// HELPER FUNCTIONS
// ------------------------------------------

const hashOTP = (otp) => {
  return crypto.createHash("sha256").update(otp).digest("hex");
};

const compareOTP = (otp, storedHash) => {
  const inputHash = Buffer.from(hashOTP(otp), "hex");
  const savedHash = Buffer.from(storedHash, "hex");

  return (
    inputHash.length === savedHash.length &&
    crypto.timingSafeEqual(inputHash, savedHash)
  );
};

const createToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error("JWT_SECRET is missing");
  }

  return jwt.sign(
    {
      id: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
};

// Create and send OTP
const createOTP = async (user, purpose) => {
  const otp = crypto.randomInt(100000, 1000000).toString();

  await OTP.deleteMany({
    userId: user._id,
    purpose,
  });

  await OTP.create({
    userId: user._id,
    otpHash: hashOTP(otp),
    purpose,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000),
  });

  try {
    await sendEmail(user.email, otp);
  } catch (error) {
    await OTP.deleteMany({
      userId: user._id,
      purpose,
    });

    throw error;
  }
};

// Find and validate OTP
const verifyOTPRecord = async (user, otp, purpose) => {
  const otpRecord = await OTP.findOne({
    userId: user._id,
    purpose,
  });

  if (!otpRecord || otpRecord.expiresAt <= new Date()) {
    await OTP.deleteMany({
      userId: user._id,
      purpose,
    });

    return {
      valid: false,
      status: 400,
      message: "OTP expired or invalid",
    };
  }

  if (otpRecord.attempts >= 5) {
    await OTP.deleteMany({
      userId: user._id,
      purpose,
    });

    return {
      valid: false,
      status: 429,
      message: "Too many attempts. Please request a new OTP",
    };
  }

  const isValid = compareOTP(String(otp), otpRecord.otpHash);

  if (!isValid) {
    otpRecord.attempts += 1;
    await otpRecord.save();

    return {
      valid: false,
      status: 400,
      message: "Incorrect OTP",
      remainingAttempts: 5 - otpRecord.attempts,
    };
  }

  return {
    valid: true,
    otpRecord,
  };
};

// ------------------------------------------
// 1. REGISTER USER
// ------------------------------------------

exports.registerUser = async (req, res) => {
  try {
    const {
      fullName,
      email,
      phone,
      dob,
      drivingLicence,
      password,
      studentRider,
    } = req.body || {};

    if (
      !fullName ||
      !email ||
      !phone ||
      !dob ||
      !drivingLicence ||
      !password
    ) {
      return res.status(400).json({
        message: "Please fill all required fields",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters",
      });
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedPhone = phone.trim();

    const existingUser = await User.findOne({
      $or: [
        { email: normalizedEmail },
        { phone: normalizedPhone },
      ],
    });

    if (existingUser) {
      return res.status(409).json({
        message: "Email or phone number already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

  // Convert DD/MM/YYYY into YYYY-MM-DD
const [day, month, year] = dob.split("/");

const formattedDob = new Date(
  `${year}-${month}-${day}T00:00:00.000Z`
);

if (
  !day ||
  !month ||
  !year ||
  Number(day) < 1 ||
  Number(day) > 31 ||
  Number(month) < 1 ||
  Number(month) > 12 ||
  isNaN(formattedDob.getTime()) ||
  formattedDob.getUTCDate() !== Number(day) ||
  formattedDob.getUTCMonth() + 1 !== Number(month) ||
  formattedDob.getUTCFullYear() !== Number(year)
) {
  return res.status(400).json({
    message: "Please enter a valid date of birth",
  });
}

const user = await User.create({
  fullName: fullName.trim(),
  email: normalizedEmail,
  phone: normalizedPhone,
  dob: formattedDob,
  drivingLicence: drivingLicence.trim().toUpperCase(),
  password: hashedPassword,
  studentRider: studentRider === true || studentRider === "true",
  isEmailVerified: false,
});

    // Send registration OTP
    try {
      await createOTP(user, "registration");
    } catch (error) {
      await User.findByIdAndDelete(user._id);
      throw error;
    }

    return res.status(201).json({
      success: true,
      requiresOTP: true,
      message: "Registration OTP sent to your email",
      email: user.email,
    });

  } catch (error) {
    console.error("Registration error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Email or phone number already registered",
      });
    }

    return res.status(500).json({
      message: "Registration failed. Please try again",
    });
  }
};

// ------------------------------------------
// 2. VERIFY REGISTRATION OTP
// ------------------------------------------

exports.verifyRegistrationOTP = async (req, res) => {
  try {
    const { email, otp } = req.body || {};

    if (!email || !otp || !/^\d{6}$/.test(String(otp))) {
      return res.status(400).json({
        message: "Enter a valid 6-digit OTP",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired OTP",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        message: "Email is already verified. Please login",
      });
    }

    const result = await verifyOTPRecord(
      user,
      otp,
      "registration"
    );

    if (!result.valid) {
      return res.status(result.status).json({
        message: result.message,
        remainingAttempts: result.remainingAttempts,
      });
    }

    user.isEmailVerified = true;
    await user.save();

    await OTP.deleteMany({
      userId: user._id,
      purpose: "registration",
    });

    return res.status(200).json({
      success: true,
      message: "Email verified successfully. Please login",
    });

  } catch (error) {
    console.error("Registration OTP error:", error);

    return res.status(500).json({
      message: "Registration OTP verification failed",
    });
  }
};

// ------------------------------------------
// 3. RESEND REGISTRATION OTP
// ------------------------------------------

exports.resendRegistrationOTP = async (req, res) => {
  try {
    const { email } = req.body || {};

    if (!email) {
      return res.status(400).json({
        message: "Email is required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(404).json({
        message: "Registration account not found",
      });
    }

    if (user.isEmailVerified) {
      return res.status(400).json({
        message: "Email is already verified. Please login",
      });
    }

    await createOTP(user, "registration");

    return res.status(200).json({
      success: true,
      message: "New registration OTP sent successfully",
    });

  } catch (error) {
    console.error("Resend registration OTP error:", error);

    return res.status(500).json({
      message: "Unable to resend OTP",
    });
  }
};

// ------------------------------------------
// 4. NORMAL RIDER LOGIN - NO OTP
// ------------------------------------------

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user || !user.password) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (user.role === "admin") {
      return res.status(403).json({
        message: "Please use the admin login",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (user.isEmailVerified === false) {
      return res.status(403).json({
        message: "Please verify your email before login",
        requiresVerification: true,
      });
    }

    const token = createToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        role: user.role,
      },
    });

  } catch (error) {
    console.error("Login error:", error);

    return res.status(500).json({
      message: "Unable to process login",
    });
  }
};

// ------------------------------------------
// 5. ADMIN LOGIN WITH OTP
// ------------------------------------------

exports.adminLogin = async (req, res) => {
  try {
    const { email, password } = req.body || {};

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select("+password");

    if (!user || !user.password) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    if (user.role !== "admin") {
      return res.status(403).json({
        message: "Access denied. Admin only.",
      });
    }

    const isMatch = await bcrypt.compare(password, user.password);

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid email or password",
      });
    }

    await createOTP(user, "login");

    return res.status(200).json({
      success: true,
      requiresOTP: true,
      message: "Admin OTP sent to your registered email",
    });

  } catch (error) {
    console.error("Admin login error:", error);

    return res.status(500).json({
      message: "Unable to process admin login",
    });
  }
};

// ------------------------------------------
// 6. VERIFY ADMIN LOGIN OTP
// ------------------------------------------

exports.verifyAdminLoginOTP = async (req, res) => {
  try {
    const { email, otp } = req.body || {};

    if (!email || !otp || !/^\d{6}$/.test(String(otp))) {
      return res.status(400).json({
        message: "Enter a valid 6-digit OTP",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user || user.role !== "admin") {
      return res.status(403).json({
        message: "Admin account not found",
      });
    }

    const result = await verifyOTPRecord(user, otp, "login");

    if (!result.valid) {
      return res.status(result.status).json({
        message: result.message,
        remainingAttempts: result.remainingAttempts,
      });
    }

    await OTP.deleteMany({
      userId: user._id,
      purpose: "login",
    });

    const token = createToken(user);

    return res.status(200).json({
      success: true,
      message: "Admin login successful",
      token,
      user: {
        id: user._id,
        fullName: user.fullName,
        email: user.email,
        role: user.role,
      },
    });

  } catch (error) {
    console.error("Admin OTP verification error:", error);

    return res.status(500).json({
      message: "Admin OTP verification failed",
    });
  }
};

// ------------------------------------------
// 7. GET LOGGED-IN USER
// ------------------------------------------

exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });

  } catch (error) {
    console.error("Get user error:", error);

    return res.status(500).json({
      message: "Unable to get user details",
    });
  }
};

// ------------------------------------------
// 8. FORGOT PASSWORD
// ------------------------------------------

exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body || {};

    if (!email) {
      return res.status(400).json({
        message: "Email is required",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(200).json({
        success: true,
        message: "If the account exists, an OTP will be sent",
      });
    }

    await createOTP(user, "forgot-password");

    return res.status(200).json({
      success: true,
      message: "If the account exists, an OTP will be sent",
    });

  } catch (error) {
    console.error("Forgot password error:", error);

    return res.status(500).json({
      message: "Unable to process request",
    });
  }
};

// ------------------------------------------
// 9. VERIFY FORGOT PASSWORD OTP
// ------------------------------------------

exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body || {};

    if (!email || !otp || !/^\d{6}$/.test(String(otp))) {
      return res.status(400).json({
        message: "Enter a valid 6-digit OTP",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired OTP",
      });
    }

    const result = await verifyOTPRecord(
      user,
      otp,
      "forgot-password"
    );

    if (!result.valid) {
      return res.status(result.status).json({
        message: result.message,
        remainingAttempts: result.remainingAttempts,
      });
    }

    return res.status(200).json({
      success: true,
      message: "OTP verified successfully",
    });

  } catch (error) {
    console.error("Forgot password OTP error:", error);

    return res.status(500).json({
      message: "OTP verification failed",
    });
  }
};

// ------------------------------------------
// 10. RESET PASSWORD
// ------------------------------------------

exports.resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body || {};

    if (!email || !otp || !newPassword) {
      return res.status(400).json({
        message: "Email, OTP and new password are required",
      });
    }

    if (String(newPassword).length < 8) {
      return res.status(400).json({
        message: "Password must contain at least 8 characters",
      });
    }

    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired OTP",
      });
    }

    const result = await verifyOTPRecord(
      user,
      otp,
      "forgot-password"
    );

    if (!result.valid) {
      return res.status(result.status).json({
        message: result.message,
        remainingAttempts: result.remainingAttempts,
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    await OTP.deleteMany({
      userId: user._id,
      purpose: "forgot-password",
    });

    return res.status(200).json({
      success: true,
      message: "Password reset successfully",
    });

  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      message: "Password reset failed",
    });
  }
};
