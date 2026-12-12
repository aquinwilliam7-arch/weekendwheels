
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/authContext";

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
  const { login } = useAuth();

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
      const msg = "Email not found. Please register or log in again.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!purpose) {
      const msg = "Verification type missing. Please start again.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!/^\d{6}$/.test(otp)) {
      const msg = "Please enter a valid 6-digit OTP.";
      setError(msg);
      toast.error(msg);
      return;
    }

    let endpoint;

    if (purpose === "registration") {
      endpoint = "/verify-registration-otp";
    } else if (purpose === "admin") {
      endpoint = "/admin/verify-login-otp";
    } else {
      const msg = "Invalid OTP verification type.";
      setError(msg);
      toast.error(msg);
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
        if (purpose === "admin") {
          localStorage.setItem("adminToken", data.token);
        } else {
          login(data.token, data.user);
        }
      }

      if (purpose === "registration") {
        setMessage("Registration successful! Please log in.");
        toast.success("Registration successful! Please log in.");

        setTimeout(() => {
          navigate("/login", {
            replace: true,
            state: {
              successMessage: "Email verified successfully. You can now log in.",
            },
          });
        }, 1000);
      } else {
        setMessage("Admin OTP verified successfully!");
        toast.success("Admin OTP verified successfully!");
        navigate("/admin/dashboard", { replace: true });
      }
    } catch (err) {
      const errMsg = err.message || "Something went wrong.";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setMessage("");

    if (!email) {
      const msg = "Email not found. Please start again.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (purpose !== "registration") {
      const msg = "Resend is not configured for this verification type.";
      setError(msg);
      toast.error(msg);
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

      const successMsg = data.message || "A new OTP has been sent to your email.";
      setMessage(successMsg);
      toast.success(successMsg);
      setOtp("");
    } catch (err) {
      const errMsg = err.message || "Could not resend OTP.";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f6] font-sans text-[#172033]">
      <header className="h-[85px] min-h-[85px] px-8 max-[600px]:px-[18px] bg-white flex items-center justify-between">
        <a href="/" className="flex flex-col no-underline text-[#111827]" aria-label="Weekend Wheels home">
          <span className="text-[21px] font-black tracking-[1px]">WEEKEND WHEELS</span>
          <span className="text-[7px] tracking-[1.5px] font-bold">RENT. RIDE. EXPLORE.</span>
        </a>

        <div className="flex items-center gap-2 text-xs text-[#64748b] max-[600px]:text-[11px]">
          <span>Need quick assistance?</span>
          <a href="#support" className="text-[#ea4b0b] no-underline font-bold">Support</a>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex justify-center items-stretch bg-[#f4f4f5]">
        <section className="w-full max-w-[560px] max-[768px]:max-w-[520px] max-[600px]:max-w-full min-h-full px-[65px] py-[65px] max-[768px]:px-10 max-[768px]:py-[55px] max-[600px]:px-[25px] max-[600px]:py-[45px] bg-white flex flex-col items-center justify-center">
          <span className="inline-block self-center px-[13px] py-1.5 rounded-[20px] bg-[#fff0e9] text-[#e84b0b] text-[10px] font-extrabold tracking-[0.5px] mb-5">
            EMAIL VERIFICATION
          </span>

          <h1 className="w-full text-center text-[34px] max-[768px]:text-[30px] max-[600px]:text-[26px] max-[360px]:text-2xl font-black leading-[1.2] tracking-[-0.7px] mb-3">
            VERIFY YOUR EMAIL
          </h1>

          <p className="w-full text-center text-[#64748b] text-[15px] max-[600px]:text-sm leading-[1.7] mb-[35px]">
            We have sent a 6-digit verification code to:
            <br />
            <strong className="text-[#172033] font-bold [overflow-wrap:anywhere]">{email || "Your email"}</strong>
          </p>

          <form onSubmit={handleVerify} noValidate className="w-full max-w-[390px] max-[600px]:max-w-full">
            <label
              className="block text-center mt-0 mb-[13px] text-[11px] font-extrabold tracking-[0.5px] text-[#263449]"
              htmlFor="rl-otp"
            >
              ENTER YOUR OTP
            </label>

            <div className="w-full h-[58px] mb-5 flex items-center border border-[#dce1e8] rounded-lg bg-white transition-[border-color,box-shadow] duration-200 focus-within:border-[#ff571b] focus-within:shadow-[0_0_0_3px_rgba(255,87,27,0.08)]">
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
                className="flex-1 min-w-0 w-full h-full px-3.5 border-none outline-none bg-transparent text-[#172033] text-center text-[22px] font-bold tracking-[9px] max-[600px]:tracking-[7px] placeholder:text-[#9aa4b4] placeholder:text-sm placeholder:font-normal placeholder:tracking-[1px]"
                required
              />
            </div>

            {error && (
              <p className="mb-3.5 text-[#dc2626] text-[13px] text-center" role="alert">
                {error}
              </p>
            )}

            {message && (
              <p className="mb-3.5 text-[#15803d] text-[13px] text-center" role="status">
                {message}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-[54px] max-[600px]:h-[52px] border-none rounded-lg bg-[#ff571b] text-white text-sm font-extrabold tracking-[0.4px] cursor-pointer transition-[background,transform] duration-200 hover:bg-[#e94b0b] hover:-translate-y-px disabled:opacity-65 disabled:cursor-not-allowed disabled:transform-none"
              disabled={loading || resending}
            >
              {loading ? "VERIFYING..." : "VERIFY OTP →"}
            </button>

            {purpose === "registration" && (
              <button
                type="button"
                className="block w-full border-none bg-transparent cursor-pointer font-inherit mt-5 text-[#e94b0b] text-[13px] font-bold hover:underline disabled:opacity-60 disabled:cursor-not-allowed"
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
              className="block w-full border-none bg-transparent cursor-pointer font-inherit mt-[13px] text-[#64748b] text-xs hover:underline"
              onClick={() => navigate("/login")}
            >
              Back to login
            </button>
          </form>

          <div className="w-full mt-[38px] flex items-center justify-center flex-wrap gap-3.5">
            <span className="flex items-center gap-[5px] text-[#64748b] text-[9px] font-extrabold tracking-[0.3px]">
              <ShieldIcon />
              256-BIT SSL ENCRYPTED
            </span>

            <i aria-hidden="true" />

            <span className="flex items-center gap-[5px] text-[#64748b] text-[9px] font-extrabold tracking-[0.3px]">
              <ShieldIcon />
              VERIFIED DMV PARTNER
            </span>
          </div>
        </section>
      </main>

      <footer className="min-h-12 px-8 py-3 max-[600px]:flex-col max-[600px]:text-center max-[600px]:p-[15px] flex items-center justify-between gap-[15px] bg-white text-[#8490a1] text-[10px]">
        <span>
          © {new Date().getFullYear()} Weekend Wheels Inc. All rights reserved.
          Built for two-wheel wanderers.
        </span>

        <nav aria-label="Footer" className="flex gap-[18px] max-[600px]:flex-wrap max-[600px]:justify-center">
          <a href="#roadside" className="text-[#64748b] no-underline hover:text-[#ff571b]">Roadside Assist</a>
          <a href="#terms" className="text-[#64748b] no-underline hover:text-[#ff571b]">Rental Terms</a>
          <a href="#privacy" className="text-[#64748b] no-underline hover:text-[#ff571b]">Privacy Policy</a>
        </nav>
      </footer>
    </div>
  );
}
