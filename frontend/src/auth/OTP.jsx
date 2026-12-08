
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "../style/login.css";
import "../style/OTP.css";

const API_URL = "http://localhost:5000/api/auth";

const ShieldIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z" />
  </svg>
);

export default function OTP() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";
  const purpose = location.state?.purpose || "";

  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleVerify = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!email) {
      setError("Email not found. Please register or log in again.");
      return;
    }

    if (!purpose) {
      setError("Verification type missing. Please start again.");
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter a valid 6-digit OTP.");
      return;
    }

    let endpoint;

    if (purpose === "registration") {
      endpoint = "/verify-registration-otp";
    } else if (purpose === "admin") {
      endpoint = "/admin/verify-login-otp";
    } else {
      setError("Invalid OTP verification type.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      if (data.token) {
        localStorage.setItem("token", data.token);
      }

      if (purpose === "registration") {
        setMessage("Registration successful! Please log in.");

        setTimeout(() => {
          navigate("/login", {
            state: {
              successMessage: "Email verified successfully. You can now log in.",
            },
          });
        }, 1000);
      } else {
        setMessage("Admin OTP verified successfully!");

        // We will connect the admin dashboard route after checking App.jsx.
      }
    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setMessage("");

    if (!email) {
      setError("Email not found. Please start again.");
      return;
    }

    if (purpose !== "registration") {
      setError("Resend is not configured for this verification type.");
      return;
    }

    try {
      setResending(true);

      const response = await fetch(
        `${API_URL}/resend-registration-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Could not resend OTP.");
      }

      setMessage(data.message || "A new OTP has been sent to your email.");
      setOtp("");
    } catch (err) {
      setError(err.message || "Could not resend OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="rl-page">
      <header className="rl-header">
        <a href="/" className="rl-brand" aria-label="Weekend Wheels home">
          <span className="rl-brand-name">WEEKEND WHEELS</span>
          <span className="rl-brand-tag">RENT. RIDE. EXPLORE.</span>
        </a>

        <div className="rl-support">
          <span>Need quick assistance?</span>
          <a href="#support">Support</a>
        </div>
      </header>

      <main className="rl-main">
        <section className="rl-panel rl-otp-panel">
          <span className="rl-badge">EMAIL VERIFICATION</span>

          <h1 className="rl-title">VERIFY YOUR EMAIL</h1>

          <p className="rl-intro">
            We have sent a 6-digit verification code to:
            <br />
            <strong className="otp-email">{email || "Your email"}</strong>
          </p>

          <form onSubmit={handleVerify} noValidate>
            <label className="rl-label" htmlFor="rl-otp">
              ENTER YOUR OTP
            </label>

            <div className="rl-field">
              <input
                id="rl-otp"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                required
              />
            </div>

            {error && (
              <p className="rl-error" role="alert">
                {error}
              </p>
            )}

            {message && (
              <p className="otp-success" role="status">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="rl-submit"
              disabled={loading || resending}
            >
              {loading ? "VERIFYING..." : "VERIFY OTP →"}
            </button>

            {purpose === "registration" && (
              <button
                type="button"
                className="otp-resend"
                onClick={handleResend}
                disabled={resending || loading}
              >
                {resending
                  ? "SENDING..."
                  : "Didn't receive the code? Resend OTP"}
              </button>
            )}

            <button
              type="button"
              className="otp-back"
              onClick={() => navigate("/login")}
            >
              Back to login
            </button>
          </form>

          <div className="rl-trust">
            <span>
              <ShieldIcon />
              256-BIT SSL ENCRYPTED
            </span>

            <i aria-hidden="true" />

            <span>
              <ShieldIcon />
              VERIFIED DMV PARTNER
            </span>
          </div>
        </section>
      </main>

      <footer className="rl-footer">
        <span>
          © {new Date().getFullYear()} Weekend Wheels Inc. All rights reserved.
          Built for two-wheel wanderers.
        </span>

        <nav aria-label="Footer">
          <a href="#roadside">Roadside Assist</a>
          <a href="#terms">Rental Terms</a>
          <a href="#privacy">Privacy Policy</a>
        </nav>
      </footer>
    </div>
  );
}
