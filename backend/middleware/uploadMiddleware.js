const path = require("path");
const multer = require("multer");

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const mime = String(file.mimetype || "").toLowerCase();
  const ext = path.extname(String(file.originalname || "")).toLowerCase();

  if (!ALLOWED_MIME_TYPES.has(mime) || !ALLOWED_EXTENSIONS.has(ext)) {
    const error = new Error("Only JPG, JPEG, PNG, and WEBP images are allowed.");
    error.statusCode = 400;
    return cb(error, false);
  }

  return cb(null, true);
};

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter,
});

const uploadFields = upload.fields([
  { name: "image", maxCount: 1 },
  { name: "profileImage", maxCount: 1 },
  { name: "avatar", maxCount: 1 },
]);

function handleAvatarUpload(req, res, next) {
  uploadFields(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            success: false,
            message: "Image size must be 5 MB or less.",
          });
        }

        if (err.code === "LIMIT_UNEXPECTED_FILE") {
          return res.status(400).json({
            success: false,
            message: "Upload field must be named 'image', 'profileImage', or 'avatar'.",
          });
        }

        return res.status(400).json({
          success: false,
          message: err.message || "Invalid file upload.",
        });
      }

      return res.status(err.statusCode || 400).json({
        success: false,
        message: err.message || "Only JPG, JPEG, PNG, and WEBP images are allowed.",
      });
    }

    req.file =
      req.files?.image?.[0] ||
      req.files?.profileImage?.[0] ||
      req.files?.avatar?.[0] ||
      null;

    return next();
  });
}

module.exports = {
  handleAvatarUpload,
};
