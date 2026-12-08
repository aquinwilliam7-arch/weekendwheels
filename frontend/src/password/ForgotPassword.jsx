
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "../style/password/forgotPassword.css";

const API_URL = "http://localhost:5000/api/auth";

const EmailIcon = () => (
  <svg
    width="17"
    height="17"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <rect x="3" y="5" width="18" height="14" rx="2" />
    <path d="m3 7 9 6 9-6" />
  </svg>
);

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
  >
    <path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6Z" />
  </svg>
);

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // SEND PASSWORD RESET OTP
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!email.trim()) {
      setError("Please enter your registered email address.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: email.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "Unable to send password reset OTP."
        );
      }

      setMessage("OTP sent successfully!");

      // Navigate to the OTP verification page
      navigate("/verify-reset-otp", {
        state: {
          email: email.trim(),
        },
      });

    } catch (err) {
      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rl-page fp-page">

      {/* HEADER */}
      <header className="rl-header">
        <a href="/" className="rl-brand">
          <span className="rl-brand-name">
            WEEKEND WHEELS
          </span>

          <span className="rl-brand-tag">
            RENT. RIDE. EXPLORE.
          </span>
        </a>

        <div className="rl-support">
          <span>Need quick assistance?</span>
          <a href="#support">Support</a>
        </div>
      </header>

      {/* MAIN */}
      <main className="rl-main fp-main">

        <section className="rl-panel fp-panel">

          <span className="rl-badge">
            ACCOUNT RECOVERY
          </span>

          <h1 className="rl-title">
            FORGOT PASSWORD?
          </h1>

          <p className="rl-intro">
            Don't worry! Enter your registered email address.
            We'll send you a verification code to reset your password.
          </p>

          <form onSubmit={handleSubmit} noValidate>

            {/* EMAIL */}
            <label
              className="rl-label"
              htmlFor="fp-email"
            >
              EMAIL ADDRESS
            </label>

            <div className="fp-input-wrapper">

              <span className="fp-input-icon">
                <EmailIcon />
              </span>

              <input
                id="fp-email"
                className="rl-field"
                type="email"
                placeholder="Enter your registered email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />

            </div>

            {/* ERROR */}
            {error && (
              <p className="rl-error" role="alert">
                {error}
              </p>
            )}

            {/* SUCCESS */}
            {message && (
              <p className="fp-success" role="status">
                {message}
              </p>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className="rl-submit fp-submit"
              disabled={loading}
            >
              {loading
                ? "SENDING OTP..."
                : "SEND RESET OTP →"}
            </button>

          </form>

          {/* BACK TO LOGIN */}
          <button
            type="button"
            className="fp-back"
            onClick={() => navigate("/login")}
          >
            ← Back to Login
          </button>

          {/* SECURITY */}
          <div className="rl-trust fp-trust">
            <span>
              <ShieldIcon />
              SECURE ACCOUNT RECOVERY
            </span>
          </div>

        </section>

      </main>

      {/* FOOTER */}
      <footer className="rl-footer">
        <span>
          © {new Date().getFullYear()} Weekend Wheels Inc.
          All rights reserved. Built for two-wheel wanderers.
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
