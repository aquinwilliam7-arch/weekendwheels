const path = require("path");
const dotenv = require("dotenv");
const { v2: cloudinary } = require("cloudinary");

const ENV_PATH = path.resolve(__dirname, "../.env");

// Ensure backend/.env is loaded even if Node was started outside the backend folder
dotenv.config({ path: ENV_PATH, quiet: true });

function getCloudinaryCredentials() {
  return {
    cloudName: String(process.env.CLOUDINARY_CLOUD_NAME || "").trim(),
    apiKey: String(process.env.CLOUDINARY_API_KEY || "").trim(),
    apiSecret: String(process.env.CLOUDINARY_API_SECRET || "").trim(),
  };
}

function getMissingCloudinaryEnvVars() {
  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  const missing = [];
  if (!cloudName) missing.push("CLOUDINARY_CLOUD_NAME");
  if (!apiKey) missing.push("CLOUDINARY_API_KEY");
  if (!apiSecret) missing.push("CLOUDINARY_API_SECRET");
  return missing;
}

function isCloudinaryConfigured() {
  return getMissingCloudinaryEnvVars().length === 0;
}

function getCloudinaryConfig() {
  if (!isCloudinaryConfigured()) {
    dotenv.config({ path: ENV_PATH, quiet: true });
  }

  const { cloudName, apiKey, apiSecret } = getCloudinaryCredentials();
  if (!cloudName || !apiKey || !apiSecret) {
    return null;
  }

  cloudinary.config({
    cloud_name: cloudName,
    api_key: apiKey,
    api_secret: apiSecret,
    secure: true,
  });

  return cloudinary;
}

// Configure on initial load when credentials are present
getCloudinaryConfig();

module.exports = {
  cloudinary,
  getCloudinaryConfig,
  getMissingCloudinaryEnvVars,
  isCloudinaryConfigured,
};
