
import { useState, useEffect } from "react";
import "../style/login.css";
import "../style/OTP.css";
import { Link, useNavigate } from "react-router-dom";

const API_URL = "http://localhost:5000/api/auth";

export default function Login() {
  const navigate = useNavigate();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [countdown, setCountdown] = useState(0);

  // OTP COUNTDOWN
  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((previous) => previous - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  // LOGIN
  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!identifier.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: identifier.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Login failed.");
      }

      if (data.requiresOTP) {
        setOtpSent(true);
        setOtp("");
        setCountdown(60);
        setSuccess("OTP sent successfully to your email.");
      } else if (data.token) {
        localStorage.setItem("token", data.token);
        navigate("/home");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // VERIFY OTP
  const handleVerifyOTP = async (e) => {
    e.preventDefault();

    setError("");
    setSuccess("");

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the 6-digit OTP.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/verify-login-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: identifier.trim(),
            otp: otp.trim(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(
          data.message || "OTP verification failed."
        );
      }

      localStorage.setItem("token", data.token);

      setSuccess("Login verified successfully!");

      navigate("/home");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // RESEND OTP
  const handleResendOTP = async () => {
    setError("");
    setSuccess("");

    if (!password) {
      setError("Please go back and enter your password again.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: identifier.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to resend OTP.");
      }

      setOtp("");
      setCountdown(60);
      setSuccess("A new OTP has been sent to your email.");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // BACK TO LOGIN
  const handleBackToLogin = () => {
    setOtpSent(false);
    setOtp("");
    setError("");
    setSuccess("");
    setCountdown(0);
  };

  // GOOGLE LOGIN
  const handleGoogleLogin = () => {
    window.location.href = `${API_URL}/google`;
  };

  return (
    <div className="rl-page">

      {/* HEADER */}
      <header className="rr-header">
        <Link to="/" className="rr-brand">
          <span className="rr-brand-name">
            WEEKEND WHEELS
          </span>
          <span className="rr-brand-tag">
            RENT. RIDE. EXPLORE.
          </span>
        </Link>

        <p className="rr-header-link">
          New rider? <Link to="/register">Create Account</Link>
        </p>
      </header>

      {/* MAIN */}
      <main className="rl-main">
        <section
          className={`rl-panel ${
            otpSent ? "rl-otp-panel" : ""
          }`}
          aria-labelledby="rl-title"
        >

          <div className="rl-badge">
            <span>Weekend Wheels</span>
          </div>

          {!otpSent ? (
            <>

              {/* LOGIN HEADING */}
              <h1 className="rl-title" id="rl-title">
                Welcome Back!
              </h1>

              <p className="rl-intro">
                Sign in to continue your journey with Weekend Wheels.
              </p>

              {/* LOGIN FORM */}
              <form onSubmit={handleSubmit}>

                {/* EMAIL */}
                <label className="rl-label" htmlFor="rl-email">
                  EMAIL ADDRESS
                </label>

                <div className="rl-field">
                  <input
                    id="rl-email"
                    type="email"
                    placeholder="Enter your email address"
                    value={identifier}
                    onChange={(e) =>
                      setIdentifier(e.target.value)
                    }
                    autoComplete="email"
                    required
                  />
                </div>

                {/* PASSWORD */}
                <label className="rl-label" htmlFor="rl-password">
                  PASSWORD
                </label>

                <div className="rl-field rl-password-field">

                  <input
                    id="rl-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    autoComplete="current-password"
                    required
                  />

                  {/* SHOW / HIDE PASSWORD */}
                  <button
                    type="button"
                    className="rl-eye"
                    onClick={() =>
                      setShowPassword((previous) => !previous)
                    }
                    aria-label={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                    title={
                      showPassword
                        ? "Hide password"
                        : "Show password"
                    }
                  >
                    {showPassword ? (

                      /* EYE OFF */
                      <svg
                        viewBox="0 0 24 24"
                        width="21"
                        height="21"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M3 3l18 18" />
                        <path d="M10.6 10.6a2 2 0 002.8 2.8" />
                        <path d="M9.9 5.2A11 11 0 0112 5c5 0 9 7 9 7a15 15 0 01-3.1 3.8" />
                        <path d="M6.2 6.2C3.5 8 2 12 2 12s4 7 10 7a10 10 0 004-.8" />
                      </svg>

                    ) : (

                      /* EYE */
                      <svg
                        viewBox="0 0 24 24"
                        width="21"
                        height="21"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>

                    )}
                  </button>
                </div>

                {/* REMEMBER AND FORGOT */}
                <div className="rl-row">

                  <label className="rl-check">
                    <input type="checkbox" />
                    <span className="rl-box">✓</span>
                    Remember me
                  </label>

                  <Link
                    to="/forgot-password"
                    className="rl-forgot"
                  >
                    Forgot Password?
                  </Link>

                </div>

                {/* ERROR */}
                {error && (
                  <p className="rl-error">{error}</p>
                )}

                {/* SUCCESS */}
                {success && (
                  <p className="otp-success">{success}</p>
                )}

                {/* SIGN IN */}
                <button
                  className="rl-submit"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Please wait..." : "Sign In"}
                </button>

              </form>

              {/* GOOGLE DIVIDER */}
              <div className="rl-divider">
                <span></span>
                <p>OR CONTINUE WITH</p>
                <span></span>
              </div>

              {/* GOOGLE LOGIN */}
              <button
                type="button"
                className="rl-google-btn"
                onClick={handleGoogleLogin}
              >

                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 48 48"
                >
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.91c-.58 2.96-2.26 5.48-4.73 7.18l7.62 5.91c4.45-4.11 7.18-10.16 7.18-17.56z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.9-5.89l-7.62-5.91c-2.12 1.42-4.83 2.26-8.28 2.26-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>

                <span>Continue with Google</span>

              </button>

              {/* REGISTER LINK */}
              <p className="rl-register">
                Don't have an account?{" "}
                <Link to="/register">Create Account</Link>
              </p>

            </>
          ) : (

            <>

              {/* OTP HEADING */}
              <h1 className="rl-title" id="rl-title">
                Verify Your Email
              </h1>

              <p className="rl-intro">
                We have sent a verification code to
                <br />
                <span className="otp-email">
                  {identifier}
                </span>
              </p>

              {/* OTP FORM */}
              <form onSubmit={handleVerifyOTP}>

                <label
                  className="rl-label"
                  htmlFor="rl-otp"
                >
                  ENTER 6-DIGIT OTP
                </label>

                <input
                  className="rl-field"
                  id="rl-otp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  placeholder="------"
                  value={otp}
                  onChange={(e) =>
                    setOtp(
                      e.target.value
                        .replace(/\D/g, "")
                        .slice(0, 6)
                    )
                  }
                  required
                />

                {error && (
                  <p className="rl-error">{error}</p>
                )}

                {success && (
                  <p className="otp-success">{success}</p>
                )}

                <button
                  className="rl-submit"
                  type="submit"
                  disabled={loading || otp.length !== 6}
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                </button>

              </form>

              {/* RESEND OTP */}
              <button
                className="otp-resend"
                type="button"
                onClick={handleResendOTP}
                disabled={loading || countdown > 0}
              >
                {countdown > 0
                  ? `Resend OTP in ${countdown}s`
                  : "Resend OTP"}
              </button>

              {/* BACK TO LOGIN */}
              <button
                className="otp-back"
                type="button"
                onClick={handleBackToLogin}
              >
                Back to Login
              </button>

            </>
          )}

          {/* FORGOT PASSWORD */}
          <div className="rl-forgot-password">
            {!otpSent && (
              <Link to="/forgot-password">
                Forgot Password?
              </Link>
            )}
          </div>

          {/* SECURITY */}
          <div className="rl-trust">
            <span>Secure Login</span>
          </div>

        </section>
      </main>

      {/* FOOTER */}
      <footer className="rl-footer">
        <p>
          © 2026 Weekend Wheels. All rights reserved.
        </p>

        <nav>
          <Link to="/">Home</Link>
          <Link to="/login">Login</Link>
        </nav>
      </footer>

    </div>
  );
}
