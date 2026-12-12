
const path = require("path");
const dotenv = require("dotenv");
dotenv.config({ path: path.resolve(__dirname, ".env"), quiet: true });

const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { getMissingCloudinaryEnvVars } = require("./config/cloudinary");

const app = express();

// Allow React frontend to communicate with backend
app.use(
  cors({
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(
  express.json({
    verify: (req, res, buf) => {
      req.rawBody = buf;
    },
  })
);

// Routes
app.use("/api/auth", require("./routes/authRoutes"));
app.use("/api/user", require("./routes/userRoutes"));
app.use("/api/admin", require("./routes/adminRoutes"));
// BIKE ROUTES
app.use("/api/bikes", require("./routes/bikeRoutes"));

app.use("/api/bookings", require("./routes/bookingRoutes"));

app.use("/api/payments", require("./routes/paymentRoutes"));

app.use("/api/coupons", require("./routes/couponRoutes"));

// JSON 404 handler for unknown API routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`,
  });
});

// Global JSON error handler
app.use((err, req, res, next) => {
  console.error("Unhandled server error:", err);
  if (res.headersSent) {
    return next(err);
  }
  res.status(err.statusCode || 500).json({
    success: false,
    message: err.message || "Internal server error",
  });
});

const startServer = async () => {
  try {
    await connectDB();

    const PORT = process.env.PORT || 5000;

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      const missingCloudinaryVars = getMissingCloudinaryEnvVars();
      if (missingCloudinaryVars.length === 0) {
        console.log("Cloudinary storage configured");
      } else {
        console.warn(
          `Cloudinary storage not configured. Missing env vars: ${missingCloudinaryVars.join(", ")}`
        );
      }
    });
  } catch (error) {
    console.log("Server startup failed:", error.message);
    process.exit(1);
  }
};

startServer();
