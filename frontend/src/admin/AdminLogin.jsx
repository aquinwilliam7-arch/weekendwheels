import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const API_URL = "http://localhost:5000/api/auth";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem("adminToken")) {
      navigate("/admin/dashboard", { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (countdown <= 0) return;

    const timer = setTimeout(() => {
      setCountdown((prev) => prev - 1);
    }, 1000);

    return () => clearTimeout(timer);
  }, [countdown]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password) {
      const msg = "Please enter email and password";
      setError(msg);
      toast.warning(msg);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Admin login failed.");
      }

      if (data.requiresOTP) {
        setOtpSent(true);
        setOtp("");
        setCountdown(60);
        toast.success(data.message || "Admin OTP sent to your registered email.");
      } else if (data.token) {
        localStorage.setItem("adminToken", data.token);
        toast.success("Admin login successful!");
        navigate("/admin/dashboard", { replace: true });
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOTP = async (e) => {
    e.preventDefault();
    setError("");

    if (!/^\d{6}$/.test(otp)) {
      const msg = "Please enter a valid 6-digit OTP.";
      setError(msg);
      toast.error(msg);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/admin/verify-login-otp`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          otp: otp.trim(),
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed.");
      }

      if (!data.token) {
        throw new Error("Admin authentication token was not received.");
      }

      localStorage.setItem("adminToken", data.token);
      toast.success(data.message || "Admin login successful!");
      navigate("/admin/dashboard", { replace: true });
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResendOTP = async () => {
    setError("");

    if (!password) {
      const msg = "Please go back and enter your password again.";
      setError(msg);
      toast.error(msg);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${API_URL}/admin/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to resend OTP.");
      }

      setOtp("");
      setCountdown(60);
      toast.success("A new admin OTP has been sent to your email.");
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setOtpSent(false);
    setOtp("");
    setError("");
    setCountdown(0);
  };

  const inputClass =
    "w-full h-12 px-3.5 border border-[#ddd] rounded-md outline-none text-[13px] box-border focus:border-[#ff571b]";

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center items-center p-[25px] font-sans">
      <div className="w-full max-w-[440px] bg-white p-[45px] max-[480px]:px-[22px] max-[480px]:py-[30px] rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.08)]">

        <div className="text-center mb-10">
          <h2 className="text-[22px] font-black tracking-[1px] text-[#171717] m-0">WEEKEND WHEELS</h2>
          <span className="inline-block mt-[7px] text-[#ff571b] text-[11px] font-extrabold tracking-[3px]">
            ADMIN PANEL
          </span>
        </div>

        <div className="text-center mb-[30px]">
          <div className="w-[52px] h-[52px] rounded-full bg-[#fff0e9] text-[#ff571b] flex justify-center items-center text-2xl mx-auto mb-[15px]">
            {otpSent ? "✉" : "⚙"}
          </div>
          <h1 className="text-[27px] font-bold text-[#222] mt-0 mb-2">
            {otpSent ? "Verify Admin OTP" : "Welcome Back"}
          </h1>
          <p className="text-[13px] text-[#888] m-0">
            {otpSent
              ? `Enter the 6-digit OTP sent to ${email.trim()}`
              : "Sign in to manage your rental platform."}
          </p>
        </div>

        {!otpSent ? (
          <form onSubmit={handleSubmit}>

            <div className="mb-[22px]">
              <label className="block text-[13px] font-bold text-[#333] mb-[9px]">Admin Email</label>
              <input
                type="email"
                placeholder="Enter admin email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                className={inputClass}
                required
              />
            </div>

            <div className="mb-[22px]">
              <label className="block text-[13px] font-bold text-[#333] mb-[9px]">Password</label>
              <div className="flex justify-end -mt-3 mb-[18px]">
                <button
                  type="button"
                  onClick={() => navigate("/admin/forgot-password")}
                  className="border-none bg-transparent text-[#ff571b] text-xs font-semibold cursor-pointer hover:text-[#e84912] hover:underline"
                >
                  Forgot Password?
                </button>
              </div>

              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                  className={`${inputClass} pr-[65px]`}
                  required
                />

                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-transparent border-none text-[#ff571b] text-[10px] font-extrabold cursor-pointer"
                >
                  {showPassword ? "HIDE" : "SHOW"}
                </button>
              </div>
            </div>

            {error && (
              <p className="mb-3 text-xs text-[#dc2626] text-center" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-[49px] bg-[#ff571b] text-white border-none rounded-md text-xs font-extrabold tracking-[1px] cursor-pointer mt-2 hover:not-disabled:bg-[#e84912] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "SENDING OTP..." : "SIGN IN TO DASHBOARD"}
            </button>

          </form>
        ) : (
          <form onSubmit={handleVerifyOTP}>

            <div className="mb-[22px]">
              <label className="block text-[13px] font-bold text-[#333] mb-[9px]">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="Enter 6-digit OTP"
                value={otp}
                onChange={(e) =>
                  setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                }
                className={`${inputClass} text-center text-lg font-bold tracking-[6px] placeholder:text-[13px] placeholder:font-normal placeholder:tracking-normal`}
                required
              />
            </div>

            {error && (
              <p className="mb-3 text-xs text-[#dc2626] text-center" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || otp.length !== 6}
              className="w-full h-[49px] bg-[#ff571b] text-white border-none rounded-md text-xs font-extrabold tracking-[1px] cursor-pointer mt-2 hover:not-disabled:bg-[#e84912] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "VERIFYING..." : "VERIFY OTP & SIGN IN"}
            </button>

            <button
              type="button"
              onClick={handleResendOTP}
              disabled={loading || countdown > 0}
              className="block mx-auto mt-4 border-none bg-transparent text-[#ff571b] text-xs font-bold cursor-pointer hover:underline disabled:text-[#94a3b8] disabled:cursor-not-allowed"
            >
              {countdown > 0 ? `Resend OTP in ${countdown}s` : "Resend OTP"}
            </button>

            <button
              type="button"
              onClick={handleBackToLogin}
              className="block mx-auto mt-3 border-none bg-transparent text-[#555] text-xs cursor-pointer hover:text-[#ff571b]"
            >
              ← Back to Admin Login
            </button>

          </form>
        )}

        <div className="text-center text-[#888] text-[11px] mt-7">
          <span className="mr-[5px]">🔒</span>
          Secure Administrator Access
        </div>

        <button
          className="block mx-auto mt-[22px] border-none bg-transparent text-[#555] text-xs cursor-pointer hover:text-[#ff571b]"
          onClick={() => navigate("/home")}
        >
          ← Back to Website
        </button>

      </div>
    </div>
  );
}
