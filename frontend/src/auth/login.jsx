
import { useState, useEffect } from "react";
import { GoogleLogin } from "@react-oauth/google";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/authContext";

const API_URL = "http://localhost:5000/api/auth";

export default function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const redirectTo = location.state?.redirectTo || "/home";
  const bookingState = location.state?.bookingState || undefined;

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    if (location.state?.successMessage) {
      toast.success(location.state.successMessage, {
        toastId: "login-redirect-success",
      });
    }
  }, [location.state?.successMessage]);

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
      const msg = "Please enter your email and password.";
      setError(msg);
      toast.error(msg);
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
        toast.success("OTP sent successfully to your email.");
      } else if (data.token) {
        login(data.token, data.user);
        toast.success("Logged in successfully!");
        navigate(redirectTo, { replace: true, state: bookingState });
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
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
      const msg = "Please enter the 6-digit OTP.";
      setError(msg);
      toast.error(msg);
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

      login(data.token, data.user);

      setSuccess("Login verified successfully!");
      toast.success("Login verified successfully!");

      navigate(redirectTo, { replace: true, state: bookingState });
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  // RESEND OTP
  const handleResendOTP = async () => {
    setError("");
    setSuccess("");

    if (!password) {
      const msg = "Please go back and enter your password again.";
      setError(msg);
      toast.error(msg);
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
      toast.success("A new OTP has been sent to your email.");
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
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
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || "").trim();

  const handleGoogleSuccess = async (credentialResponse) => {
  setError("");
  setSuccess("");

  if (!credentialResponse?.credential) {
    const msg = "Google did not return a valid credential. Please try again.";
    setError(msg);
    toast.error(msg);
    return;
  }

  try {
    setLoading(true);

    const response = await fetch(`${API_URL}/google`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        credential: credentialResponse.credential,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Google login failed");
    }

    if (data.needsProfileCompletion) {
      toast.info("Please complete your profile to continue.");
      navigate("/google-complete-profile", {
        replace: true,
        state: {
          onboardingToken: data.onboardingToken,
          redirectTo,
          bookingState,
        },
      });
      return;
    }

    if (data.token) {
      login(data.token, data.user);
      toast.success("Signed in with Google successfully!");
      navigate(redirectTo, { replace: true, state: bookingState });
    }
  } catch (err) {
    setError(err.message);
    toast.error(err.message);
  } finally {
    setLoading(false);
  }
};

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f6] font-sans text-[#172033]">

      {/* HEADER */}
      <header className="h-[85px] min-h-[85px] px-8 max-[600px]:px-[18px] bg-white flex items-center justify-between">
        <Link to="/" className="flex flex-col no-underline text-[#111827]">
          <span className="text-[21px] font-black tracking-[1px]">
            WEEKEND WHEELS
          </span>
          <span className="text-[7px] tracking-[1.5px] font-bold">
            RENT. RIDE. EXPLORE.
          </span>
        </Link>

        <p className="text-xs max-[600px]:text-[11px] text-[#64748b] [&_a]:text-[#ea4b0b] [&_a]:no-underline [&_a]:font-bold">
          New rider? <Link to="/register">Create Account</Link>
        </p>
      </header>

      {/* MAIN */}
      <main className="flex-1 min-h-0 flex justify-center items-stretch bg-[#f4f4f5]">
        <section
          className={`w-full max-w-[560px] max-[768px]:max-w-[520px] max-[600px]:max-w-full min-h-full px-[65px] py-[65px] max-[768px]:px-[45px] max-[768px]:py-[55px] max-[600px]:px-[25px] max-[600px]:py-[45px] bg-white flex flex-col justify-center ${
            otpSent
              ? "items-center max-[768px]:px-10 max-[768px]:py-[55px] max-[600px]:px-[25px] max-[600px]:py-[45px]"
              : ""
          }`}
          aria-labelledby="rl-title"
        >

          <div
            className={`inline-block px-[13px] py-1.5 rounded-[20px] bg-[#fff0e9] text-[#e84b0b] text-[10px] font-extrabold tracking-[0.5px] mb-5 ${
              otpSent ? "self-center" : "self-start"
            }`}
          >
            <span>Weekend Wheels</span>
          </div>

          {!otpSent ? (
            <>

              {/* LOGIN HEADING */}
              <h1
                className="text-[34px] max-[768px]:text-[30px] max-[600px]:text-[27px] max-[360px]:text-2xl font-black leading-[1.2] tracking-[-0.7px] mb-3"
                id="rl-title"
              >
                Welcome Back!
              </h1>

              <p className="text-[#64748b] text-[15px] max-[600px]:text-sm leading-[1.7] mb-8">
                Sign in to continue your journey with Weekend Wheels.
              </p>

              {/* LOGIN FORM */}
              <form onSubmit={handleSubmit}>

                {/* EMAIL */}
                <label
                  className="block mb-2.5 mt-[22px] text-[11px] font-extrabold tracking-[0.5px] text-[#263449]"
                  htmlFor="rl-email"
                >
                  EMAIL ADDRESS
                </label>

                <div className="w-full h-[54px] max-[600px]:h-[52px] flex items-center border border-[#dce1e8] rounded-lg bg-white transition-[border-color,box-shadow] duration-200 focus-within:border-[#ff571b] focus-within:shadow-[0_0_0_3px_rgba(255,87,27,0.08)]">
                  <input
                    id="rl-email"
                    type="email"
                    placeholder="Enter your email address"
                    value={identifier}
                    onChange={(e) =>
                      setIdentifier(e.target.value)
                    }
                    autoComplete="email"
                    className="flex-1 min-w-0 w-full h-full px-3.5 border-none outline-none bg-transparent text-[#172033] text-[15px] placeholder:text-[#9aa4b4]"
                    required
                  />
                </div>

                {/* PASSWORD */}
                <label
                  className="block mb-2.5 mt-[22px] text-[11px] font-extrabold tracking-[0.5px] text-[#263449]"
                  htmlFor="rl-password"
                >
                  PASSWORD
                </label>

                <div className="w-full h-[54px] max-[600px]:h-[52px] mb-5 flex items-center border border-[#dce1e8] rounded-lg bg-white transition-[border-color,box-shadow] duration-200 focus-within:border-[#ff571b] focus-within:shadow-[0_0_0_3px_rgba(255,87,27,0.08)]">

                  <input
                    id="rl-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) =>
                      setPassword(e.target.value)
                    }
                    autoComplete="current-password"
                    className="flex-1 min-w-0 w-full h-full pl-4 pr-3.5 border-none outline-none bg-transparent text-[#172033] text-[15px] placeholder:text-[#9aa4b4]"
                    required
                  />

                  {/* SHOW / HIDE PASSWORD */}
                  <button
                    type="button"
                    className="shrink-0 w-12 h-full flex items-center justify-center border-none bg-transparent text-[#8490a1] cursor-pointer hover:text-[#ff571b]"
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
                <div className="flex items-center justify-between max-[360px]:items-start max-[360px]:flex-col gap-2.5 mt-5 mb-[26px]">

                  <label className="flex items-center gap-[9px] text-[13px] text-[#64748b] cursor-pointer">
                    <input type="checkbox" className="peer hidden" />
                    <span className="w-4 h-4 flex items-center justify-center border border-[#cbd5e1] rounded-[3px] text-white peer-checked:bg-[#ff571b] peer-checked:border-[#ff571b]">✓</span>
                    Remember me
                  </label>

                  <Link
                    to="/forgot-password"
                    className="border-none bg-transparent text-[#e94b0b] text-[13px] font-bold cursor-pointer no-underline hover:underline"
                  >
                    Forgot Password?
                  </Link>

                </div>

                {/* ERROR */}
                {error && (
                  <p className="mb-3.5 text-[#dc2626] text-[13px]">{error}</p>
                )}

                {/* SUCCESS */}
                {success && (
                  <p className="mb-3.5 text-[#15803d] text-[13px] text-center">{success}</p>
                )}

                {/* SIGN IN */}
                <button
                  className="w-full h-[54px] max-[600px]:h-[52px] border-none rounded-lg bg-[#ff571b] text-white text-sm font-extrabold tracking-[0.4px] cursor-pointer transition-[background,transform] duration-200 hover:bg-[#e94b0b] hover:-translate-y-px disabled:opacity-65 disabled:cursor-not-allowed disabled:transform-none"
                  type="submit"
                  disabled={loading}
                >
                  {loading ? "Please wait..." : "Sign In"}
                </button>

              </form>

              {/* GOOGLE DIVIDER */}
              <div className="flex items-center gap-3 mt-[25px] mb-[18px]">
                <span className="flex-1 h-px bg-[#e2e8f0]"></span>
                <p className="text-[#8490a1] text-[10px] font-bold whitespace-nowrap tracking-[0.5px]">OR CONTINUE WITH</p>
                <span className="flex-1 h-px bg-[#e2e8f0]"></span>
              </div>

              {/* GOOGLE LOGIN */}
              <div className="w-full h-[54px] max-[600px]:h-[52px] flex items-center justify-center gap-3 border border-[#dce1e8] rounded-lg bg-white text-[#263449] text-sm font-bold cursor-pointer transition-all duration-200 hover:border-[#ff571b] hover:bg-[#fffaf7] hover:-translate-y-px [&_svg]:shrink-0">
  {googleClientId ? (
    <GoogleLogin
      onSuccess={handleGoogleSuccess}
      onError={() => {
        const msg =
          "Google sign-in could not be completed. Ensure http://localhost:5173 is added under Authorized JavaScript origins in Google Cloud Console.";
        setError(msg);
        toast.error(msg);
      }}
      theme="outline"
      size="large"
      text="continue_with"
      shape="rectangular"
      width="320"
    />
  ) : (
    <p className="mb-3.5 text-[#dc2626] text-[13px]">
      Google sign-in is not configured (VITE_GOOGLE_CLIENT_ID missing).
    </p>
  )}
</div>

              {/* REGISTER LINK */}
              <p className="mt-7 pt-[22px] border-t border-[#edf0f3] text-center text-[#64748b] text-[13px] [&_a]:text-[#e94b0b] [&_a]:font-bold [&_a]:underline">
                Don't have an account?{" "}
                <Link to="/register">Create Account</Link>
              </p>

            </>
          ) : (

            <>

              {/* OTP HEADING */}
              <h1
                className="w-full text-center text-[34px] max-[768px]:text-[30px] max-[600px]:text-[26px] max-[360px]:text-2xl font-black leading-[1.2] tracking-[-0.7px] mb-3"
                id="rl-title"
              >
                Verify Your Email
              </h1>

              <p className="w-full text-center text-[#64748b] text-[15px] max-[600px]:text-sm leading-[1.7] mb-[35px]">
                We have sent a verification code to
                <br />
                <span className="text-[#172033] font-bold [overflow-wrap:anywhere]">
                  {identifier}
                </span>
              </p>

              {/* OTP FORM */}
              <form onSubmit={handleVerifyOTP} className="w-full max-w-[390px] max-[600px]:max-w-full">

                <label
                  className="block text-center mt-0 mb-[13px] text-[11px] font-extrabold tracking-[0.5px] text-[#263449]"
                  htmlFor="rl-otp"
                >
                  ENTER 6-DIGIT OTP
                </label>

                <input
                  className="w-full h-[60px] mb-[22px] flex items-center border border-[#dce1e8] rounded-lg bg-white px-3.5 text-center text-2xl font-bold tracking-[12px] max-[360px]:tracking-[7px] text-[#172033] outline-none placeholder:text-[#9aa4b4] placeholder:text-sm placeholder:font-normal placeholder:tracking-[1px] focus:border-[#ff571b] focus:shadow-[0_0_0_3px_rgba(255,87,27,0.08)] transition-[border-color,box-shadow] duration-200"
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
                  <p className="mb-3.5 text-[#dc2626] text-[13px] text-center">{error}</p>
                )}

                {success && (
                  <p className="mb-3.5 text-[#15803d] text-[13px] text-center">{success}</p>
                )}

                <button
                  className="w-full h-[55px] border-none rounded-lg bg-[#ff571b] text-white text-sm font-extrabold tracking-[0.4px] cursor-pointer transition-[background,transform] duration-200 hover:bg-[#e94b0b] hover:-translate-y-px disabled:opacity-65 disabled:cursor-not-allowed disabled:transform-none"
                  type="submit"
                  disabled={loading || otp.length !== 6}
                >
                  {loading ? "Verifying..." : "Verify OTP"}
                </button>

              </form>

              {/* RESEND OTP */}
              <button
                className="block w-full border-none bg-transparent text-[#e94b0b] text-[13px] font-bold cursor-pointer mt-5 hover:underline disabled:opacity-60 disabled:text-[#94a3b8] disabled:cursor-not-allowed"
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
                className="block w-full border-none bg-transparent text-[#64748b] text-xs cursor-pointer mt-[13px] hover:underline"
                type="button"
                onClick={handleBackToLogin}
              >
                Back to Login
              </button>

            </>
          )}

          {/* FORGOT PASSWORD */}
          <div className="flex justify-center items-center w-full mt-2.5 [&_a]:text-[#e94b0b] [&_a]:text-[13px] [&_a]:font-bold [&_a]:underline [&_a]:cursor-pointer [&_a]:transition-colors [&_a]:duration-200 [&_a:hover]:text-[#ff571b]">
            {!otpSent && (
              <Link to="/forgot-password">
                Forgot Password?
              </Link>
            )}
          </div>

          {/* SECURITY */}
          <div className={`w-full flex items-center justify-center flex-wrap gap-3.5 ${otpSent ? "mt-[38px]" : "mt-[30px]"}`}>
            <span className="flex items-center gap-[5px] text-[#64748b] text-[9px] font-extrabold tracking-[0.3px]">Secure Login</span>
          </div>

        </section>
      </main>

      {/* FOOTER */}
      <footer className="min-h-12 px-8 py-3 max-[600px]:flex-col max-[600px]:text-center max-[600px]:p-[15px] flex items-center justify-between gap-[15px] bg-white text-[#8490a1] text-[10px]">
        <p>
          © 2026 Weekend Wheels. All rights reserved.
        </p>

        <nav className="flex gap-[18px] max-[600px]:flex-wrap max-[600px]:justify-center">
          <Link to="/" className="text-[#64748b] no-underline hover:text-[#ff571b]">Home</Link>
          <Link to="/login" className="text-[#64748b] no-underline hover:text-[#ff571b]">Login</Link>
        </nav>
      </footer>

    </div>
  );
}
