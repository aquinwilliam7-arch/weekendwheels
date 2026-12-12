
  const bcrypt = require("bcryptjs");
  const jwt = require("jsonwebtoken");
  const crypto = require("crypto");
  const { OAuth2Client } = require("google-auth-library");

  const User = require("../models/User");
  const OTP = require("../models/OTP");
  const sendEmail = require("../utils/sendEmail");
  const {
    getCloudinaryConfig,
    getMissingCloudinaryEnvVars,
  } = require("../config/cloudinary");


  // Google Authentication helper
  const getGoogleClientId = () => String(process.env.GOOGLE_CLIENT_ID || "").trim();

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

  const createToken = (user, scope = null) => {
    if (!process.env.JWT_SECRET) {
      throw new Error("JWT_SECRET is missing");
    }

    return jwt.sign(
      {
        id: user._id,
        role: scope === "rider" ? "rider" : user.role,
        ...(scope ? { scope } : {}),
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

      const token = createToken(user, user.role === "admin" ? "rider" : null);

      return res.status(200).json({
        success: true,
        message: "Login successful",
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          profileImage: user.profileImage || user.avatar || null,
          avatar: user.avatar || user.profileImage || null,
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
      const user = await User.findById(req.user.id).select(
        "-password -resetOtp -resetOtpExpires -resetOtpAttempts -resetOtpVerified -resetTokenHash -resetTokenExpires"
      );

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

  // ------------------------------------------
  // 11. GOOGLE LOGIN
  // ------------------------------------------

  exports.googleLogin = async (req, res) => {
    try {
      const { credential } = req.body || {};

      if (!credential) {
        return res.status(400).json({
          message: "Google credential is required",
        });
      }

      const googleClientId = getGoogleClientId();

      if (!googleClientId) {
        return res.status(500).json({
          message: "Google Client ID is not configured",
        });
      }

      const googleClient = new OAuth2Client(googleClientId);

      // Verify Google ID token
      const ticket = await googleClient.verifyIdToken({
        idToken: credential,
        audience: googleClientId,
      });

      const payload = ticket.getPayload();

      const googleId = payload.sub;
      const email = payload.email?.toLowerCase();
      const fullName = payload.name || "Google User";
      const avatar = payload.picture || null;

      if (!email || !payload.email_verified) {
        return res.status(401).json({
          message: "Google email is not verified",
        });
      }

      // Check whether account already exists by googleId or email
      const user = await User.findOne({
        $or: [{ googleId }, { email }],
      });

      if (user) {
        // Prevent linking a different Google account
        if (user.googleId && user.googleId !== googleId) {
          return res.status(409).json({
            message: "This email is linked to another Google account",
          });
        }

        // Check profile completeness BEFORE calling save() to avoid Mongoose required-field errors
        if (!user.phone || !user.dob || !user.drivingLicence) {
          const onboardingToken = jwt.sign(
            {
              purpose: "google-profile",
              googleId,
              email,
              fullName,
              avatar,
            },
            process.env.JWT_SECRET,
            { expiresIn: "10m" }
          );

          return res.status(200).json({
            success: true,
            needsProfileCompletion: true,
            onboardingToken,
            message: "Please complete your profile",
          });
        }

        // Link Google account to existing verified email & sync Google avatar only when no picture exists
        const existingPhoto = user.profileImage || user.avatar;
        if (
          user.googleId !== googleId ||
          !user.isEmailVerified ||
          (avatar && !existingPhoto)
        ) {
          user.googleId = googleId;
          user.isEmailVerified = true;
          if (avatar && !existingPhoto) {
            user.avatar = avatar;
            user.profileImage = avatar;
          }
          await user.save();
        }

        const token = createToken(user, user.role === "admin" ? "rider" : null);

        return res.status(200).json({
          success: true,
          message: "Google login successful",
          token,
          user: {
            id: user._id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            profileImage: user.profileImage || user.avatar || null,
            avatar: user.avatar || user.profileImage || null,
            role: user.role,
          },
        });
      }

      // New Google user: ask for required profile details
      const onboardingToken = jwt.sign(
        {
          purpose: "google-profile",
          googleId,
          email,
          fullName,
          avatar,
        },
        process.env.JWT_SECRET,
        { expiresIn: "10m" }
      );

      return res.status(200).json({
        success: true,
        needsProfileCompletion: true,
        onboardingToken,
        message: "Please complete your profile",
      });

    } catch (error) {
      console.error("Google login error:", error);

      const errorText = String(error?.message || "");
      let clientMessage = "Google authentication failed";

      if (
        errorText.includes("Wrong recipient") ||
        errorText.includes("audience")
      ) {
        clientMessage =
          "Google Client ID mismatch between frontend and backend.";
      } else if (
        errorText.includes("Token used too late") ||
        errorText.includes("Token used too early")
      ) {
        clientMessage =
          "Google token expired or system clock is out of sync. Please check your device date/time and try again.";
      } else if (
        errorText.includes("ENOTFOUND") ||
        errorText.includes("ETIMEDOUT") ||
        errorText.includes("fetch")
      ) {
        clientMessage =
          "Could not reach Google servers to verify your sign-in.";
      }

      return res.status(401).json({
        message: clientMessage,
      });
    }
  };


  // ------------------------------------------
  // 12. COMPLETE GOOGLE PROFILE
  // ------------------------------------------

  exports.googleCompleteProfile = async (req, res) => {
    try {
      const {
        onboardingToken,
        phone,
        dob,
        drivingLicence,
      } = req.body || {};

      if (!onboardingToken || !phone || !dob || !drivingLicence) {
        return res.status(400).json({
          message: "Please complete all required profile fields",
        });
      }

      // Verify temporary onboarding token
      let decoded;

      try {
        decoded = jwt.verify(
          onboardingToken,
          process.env.JWT_SECRET
        );
      } catch (error) {
        return res.status(401).json({
          message: "Profile session expired. Please sign in with Google again",
        });
      }

      if (decoded.purpose !== "google-profile") {
        return res.status(401).json({
          message: "Invalid profile session",
        });
      }

      const normalizedPhone = String(phone).trim();
      const normalizedLicence = String(drivingLicence)
        .trim()
        .toUpperCase();

      // Validate phone number
      if (!/^\d{10}$/.test(normalizedPhone)) {
        return res.status(400).json({
          message: "Enter a valid 10-digit phone number",
        });
      }

      // Validate date of birth (YYYY-MM-DD)
      const formattedDob = new Date(`${dob}T00:00:00.000Z`);

      if (
        !/^\d{4}-\d{2}-\d{2}$/.test(dob) ||
        isNaN(formattedDob.getTime()) ||
        formattedDob.toISOString().slice(0, 10) !== dob
      ) {
        return res.status(400).json({
          message: "Enter a valid date of birth",
        });
      }

      // Check whether account was created already
      let user = await User.findOne({
        email: decoded.email,
      });

      // Check duplicate phone (excluding the current incomplete account if any)
      const existingPhone = await User.findOne({
        phone: { $in: [normalizedPhone, `+91${normalizedPhone}`] },
      });

      if (
        existingPhone &&
        (!user || existingPhone._id.toString() !== user._id.toString())
      ) {
        return res.status(409).json({
          message: "Phone number is already registered",
        });
      }

      if (user) {
        if (
          user.googleId &&
          user.googleId !== decoded.googleId
        ) {
          return res.status(409).json({
            message: "Google account mismatch",
          });
        }

        // Complete an existing incomplete account
        user.googleId = decoded.googleId;
        user.phone = normalizedPhone;
        user.dob = formattedDob;
        user.drivingLicence = normalizedLicence;
        user.isEmailVerified = true;
        if (decoded.avatar && !user.profileImage && !user.avatar) {
          user.avatar = decoded.avatar;
          user.profileImage = decoded.avatar;
        }

        await user.save();
      } else {
        user = await User.create({
          fullName: decoded.fullName,
          email: decoded.email,
          googleId: decoded.googleId,
          profileImage: decoded.avatar || null,
          avatar: decoded.avatar || null,
          phone: normalizedPhone,
          dob: formattedDob,
          drivingLicence: normalizedLicence,
          password: null,
          isEmailVerified: true,
          role: "rider",
        });
      }

      const token = createToken(user);

      return res.status(201).json({
        success: true,
        message: "Google account created successfully",
        token,
        user: {
          id: user._id,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone,
          profileImage: user.profileImage || user.avatar || null,
          avatar: user.avatar || user.profileImage || null,
          role: user.role,
        },
      });

    } catch (error) {
      console.error("Google profile completion error:", error);

      if (error.code === 11000) {
        return res.status(409).json({
          message: "Email, phone or Google account is already registered",
        });
      }

      return res.status(500).json({
        message: "Unable to complete Google profile",
      });
    }
  };

  // ------------------------------------------
  // ADMIN FORGOT PASSWORD
  // ------------------------------------------

  exports.adminForgotPassword = async (req, res) => {
    try {
      const { email } = req.body || {};

      if (!email) {
        return res.status(400).json({
          message: "Email is required",
        });
      }

      const user = await User.findOne({
        email: email.trim().toLowerCase(),
        role: "admin",
      });

      if (user) {
        await createOTP(user, "admin-forgot-password");
      }

      return res.status(200).json({
        success: true,
        message: "If the admin account exists, an OTP will be sent",
      });
    } catch (error) {
      console.error("Admin forgot password error:", error);

      return res.status(500).json({
        message: "Unable to process request",
      });
    }
  };


  // ------------------------------------------
  // VERIFY ADMIN FORGOT PASSWORD OTP
  // ------------------------------------------

  exports.adminVerifyForgotPasswordOTP = async (req, res) => {
    try {
      const { email, otp } = req.body || {};

      if (!email || !otp || !/^\d{6}$/.test(String(otp))) {
        return res.status(400).json({
          message: "Enter a valid 6-digit OTP",
        });
      }

      const user = await User.findOne({
        email: email.trim().toLowerCase(),
        role: "admin",
      });

      if (!user) {
        return res.status(400).json({
          message: "Invalid or expired OTP",
        });
      }

      const result = await verifyOTPRecord(
        user,
        otp,
        "admin-forgot-password"
      );

      if (!result.valid) {
        return res.status(result.status).json({
          message: result.message,
          remainingAttempts: result.remainingAttempts,
        });
      }

      return res.status(200).json({
        success: true,
        message: "Admin OTP verified successfully",
      });
    } catch (error) {
      console.error("Admin OTP verification error:", error);

      return res.status(500).json({
        message: "OTP verification failed",
      });
    }
  };


  // ------------------------------------------
  // RESET ADMIN PASSWORD
  // ------------------------------------------

  exports.adminResetPassword = async (req, res) => {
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
        role: "admin",
      });

      if (!user) {
        return res.status(400).json({
          message: "Invalid or expired OTP",
        });
      }

      const result = await verifyOTPRecord(
        user,
        otp,
        "admin-forgot-password"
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
        purpose: "admin-forgot-password",
      });

      return res.status(200).json({
        success: true,
        message: "Admin password reset successfully",
      });
    } catch (error) {
      console.error("Admin password reset error:", error);

      return res.status(500).json({
        message: "Admin password reset failed",
      });
    }
  };

// ------------------------------------------
// 13. GET TOTAL USERS (ADMIN DASHBOARD)
// ------------------------------------------

exports.getTotalUsers = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({
      role: "rider",
    });

    return res.status(200).json({
      success: true,
      totalUsers,
    });
  } catch (error) {
    console.error("Total users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch total users",
    });
  }
};

// ------------------------------------------
// 14. USER MANAGEMENT (ADMIN)
// ------------------------------------------

exports.getAllUsers = async (req, res) => {
  try {
    const users = await User.find()
      .select(
        "-password -resetOtp -resetOtpExpires -resetOtpAttempts -resetOtpVerified -resetTokenHash -resetTokenExpires"
      )
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users,
    });
  } catch (error) {
    console.error("Get all users error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch users",
    });
  }
};

exports.getCustomersForAdmin = async (req, res) => {
  try {
    const customers = await User.find({ role: "rider" })
      .select("fullName email phone")
      .sort({ fullName: 1 });

    return res.status(200).json({
      success: true,
      count: customers.length,
      customers,
    });
  } catch (error) {
    console.error("Get customers for admin error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch customers",
    });
  }
};

exports.getUserByIdForAdmin = async (req, res) => {
  try {
    const mongoose = require("mongoose");
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    const user = await User.findById(userId).select(
      "-password -resetOtp -resetOtpExpires -resetOtpAttempts -resetOtpVerified -resetTokenHash -resetTokenExpires"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    console.error("Admin get user by id error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch user details",
    });
  }
};

exports.updateUserByAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { role, isEmailVerified, studentRider } = req.body || {};

    const user = await User.findById(id).select(
      "-password -resetOtp -resetOtpExpires -resetOtpAttempts -resetOtpVerified -resetTokenHash -resetTokenExpires"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (role !== undefined) {
      if (!["rider", "admin"].includes(role)) {
        return res.status(400).json({
          success: false,
          message: "Invalid role specified",
        });
      }

      if (String(user._id) === String(req.user._id) && role !== "admin") {
        return res.status(400).json({
          success: false,
          message: "You cannot remove your own admin role",
        });
      }

      user.role = role;
    }

    if (isEmailVerified !== undefined) {
      user.isEmailVerified = Boolean(isEmailVerified);
    }

    if (studentRider !== undefined) {
      user.studentRider = Boolean(studentRider);
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User updated successfully",
      user,
    });
  } catch (error) {
    console.error("Admin update user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update user",
    });
  }
};

exports.deleteUserByAdmin = async (req, res) => {
  try {
    const { id } = req.params;

    if (String(id) === String(req.user._id)) {
      return res.status(400).json({
        success: false,
        message: "You cannot delete your own admin account",
      });
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "User deleted successfully",
    });
  } catch (error) {
    console.error("Admin delete user error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete user",
    });
  }
};

exports.uploadProfilePicture = async (req, res) => {
  try {
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({
        success: false,
        message: "Please select an image file (JPG, JPEG, PNG, or WEBP) to upload.",
      });
    }

    const cloudinary = getCloudinaryConfig();
    if (!cloudinary) {
      const missingVars = getMissingCloudinaryEnvVars();
      return res.status(500).json({
        success: false,
        message: `Image storage is not configured. Missing in backend/.env: ${missingVars.join(", ")}.`,
      });
    }

    // Always scope updates strictly to the authenticated user from req.user._id
    const user = await User.findById(req.user._id).select(
      "+profileImagePublicId +avatarPublicId -password -resetOtp -resetOtpExpires -resetOtpAttempts -resetOtpVerified -resetTokenHash -resetTokenExpires"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const previousPublicId = user.profileImagePublicId || user.avatarPublicId;

    const uploadResult = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder: "weekend-wheels/profile-images",
          resource_type: "image",
          transformation: [
            { width: 512, height: 512, crop: "limit", quality: "auto" },
          ],
        },
        (error, result) => {
          if (error) return reject(error);
          return resolve(result);
        }
      );

      stream.end(req.file.buffer);
    });

    // Save new URL and public_id before cleaning up previous asset
    user.profileImage = uploadResult.secure_url;
    user.profileImagePublicId = uploadResult.public_id;
    user.avatar = uploadResult.secure_url;
    user.avatarPublicId = uploadResult.public_id;
    await user.save();

    if (previousPublicId && previousPublicId !== uploadResult.public_id) {
      try {
        await cloudinary.uploader.destroy(previousPublicId);
      } catch (cleanupError) {
        console.warn("Previous Cloudinary avatar cleanup failed:", cleanupError.message);
      }
    }

    const sanitizedUser = user.toObject();
    delete sanitizedUser.profileImagePublicId;
    delete sanitizedUser.avatarPublicId;

    return res.status(200).json({
      success: true,
      message: "Profile picture updated successfully.",
      user: sanitizedUser,
    });
  } catch (error) {
    console.error("Upload profile picture error:", error);

    return res.status(500).json({
      success: false,
      message: error.message || "Failed to upload profile picture.",
    });
  }
};

