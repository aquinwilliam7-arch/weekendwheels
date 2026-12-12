const crypto = require("crypto");
const Razorpay = require("razorpay");

function isConfiguredValue(value) {
  if (!value) return false;
  const trimmed = String(value).trim();
  return (
    trimmed.length > 0 &&
    !trimmed.includes("your_razorpay") &&
    !trimmed.includes("YOUR_RAZORPAY")
  );
}

function getRazorpayConfig() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!isConfiguredValue(keyId) || !isConfiguredValue(keySecret)) {
    const error = new Error(
      "Razorpay API keys are not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in backend/.env."
    );
    error.statusCode = 503;
    throw error;
  }

  return {
    keyId: String(keyId).trim(),
    keySecret: String(keySecret).trim(),
  };
}

function getRazorpayClient() {
  const { keyId, keySecret } = getRazorpayConfig();
  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
}

function safeCompareHex(expectedHex, receivedHex) {
  if (!expectedHex || !receivedHex) return false;
  const expectedBuf = Buffer.from(String(expectedHex), "utf8");
  const receivedBuf = Buffer.from(String(receivedHex), "utf8");

  if (expectedBuf.length !== receivedBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

function verifyRazorpaySignature({ orderId, paymentId, signature, keySecret }) {
  const payload = `${orderId}|${paymentId}`;
  const expectedSignature = crypto
    .createHmac("sha256", keySecret)
    .update(payload)
    .digest("hex");

  return safeCompareHex(expectedSignature, signature);
}

function verifyWebhookSignature({ rawBody, signature, webhookSecret }) {
  if (!rawBody || !signature || !webhookSecret) return false;
  const expectedSignature = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  return safeCompareHex(expectedSignature, signature);
}

module.exports = {
  getRazorpayConfig,
  getRazorpayClient,
  verifyRazorpaySignature,
  verifyWebhookSignature,
};
