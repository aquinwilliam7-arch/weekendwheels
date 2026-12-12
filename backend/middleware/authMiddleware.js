
const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Check whether the user is logged in
const protect = async (req, res, next) => {
  try {
    const header = req.headers.authorization || "";

    if (!header.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Please log in first.",
      });
    }

    const token = header.split(" ")[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return res.status(401).json({
        message: "User no longer exists.",
      });
    }

    req.user = user;
    req.authScope = decoded.scope || null;
    next();
  } catch (error) {
    return res.status(401).json({
      message: "Session expired. Please log in again.",
    });
  }
};

// Check whether the logged-in user is an admin
const adminOnly = (req, res, next) => {
  if (!req.user || req.user.role !== "admin" || req.authScope === "rider") {
    return res.status(403).json({
      message: "Access denied. Admin only.",
    });
  }

  next();
};

module.exports = {
  protect,
  adminOnly,
};
