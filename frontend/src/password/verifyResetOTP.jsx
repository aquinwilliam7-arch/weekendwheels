
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../style/password/verifyResetOTP.css";

const API_URL = "http://localhost:5000/api/auth";

export default function VerifyResetOTP() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    if (!/^\d{6}$/.test(otp)) {
      setMessage("Please enter a valid 6-digit OTP");
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`${API_URL}/verify-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          otp,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed");
      }

      navigate("/reset-password", {
        state: { email, otp },
      });
    } catch (error) {
      setMessage(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="vr-otp-page">
      <div className="vr-otp-panel">
        <h2>Verify Your OTP</h2>

        <p>
          Enter the 6-digit verification code sent to
          <strong> {email}</strong>
        </p>

        <form onSubmit={handleVerifyOTP}>
          <label htmlFor="reset-otp">Verification Code</label>

          <input
            id="reset-otp"
            type="text"
            inputMode="numeric"
            maxLength="6"
            placeholder="Enter 6-digit OTP"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, ""))
            }
          />

          {message && <p className="vr-otp-message">{message}</p>}

          <button type="submit" disabled={loading || !email}>
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <button
          type="button"
          className="vr-otp-back"
          onClick={() => navigate("/forgot-password")}
        >
          Back
        </button>
      </div>
    </div>
  );
}
