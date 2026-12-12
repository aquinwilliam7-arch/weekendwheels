
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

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
      const msg = "Please enter your registered email address.";
      setError(msg);
      toast.error(msg);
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
      toast.success("Password reset OTP sent to your email.");

      // Navigate to the OTP verification page
      navigate("/verify-reset-otp", {
        state: {
          email: email.trim(),
        },
      });

    } catch (err) {
      const errMsg = err.message || "Something went wrong.";
      setError(errMsg);
      toast.error(errMsg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f5f5f6] font-sans text-[#172033]">

      {/* HEADER */}
      <header className="h-[85px] min-h-[85px] px-8 max-[600px]:px-[18px] bg-white flex items-center justify-between">
        <a href="/" className="flex flex-col no-underline text-[#111827]">
          <span className="text-[21px] font-black tracking-[1px]">
            WEEKEND WHEELS
          </span>

          <span className="text-[7px] tracking-[1.5px] font-bold">
            RENT. RIDE. EXPLORE.
          </span>
        </a>

        <div className="flex items-center gap-2 text-xs text-[#64748b] max-[600px]:text-[11px]">
          <span>Need quick assistance?</span>
          <a href="#support" className="text-[#ea4b0b] no-underline font-bold">Support</a>
        </div>
      </header>

      {/* MAIN */}
      <main className="flex-1 min-h-0 flex items-center justify-center bg-[#f4f4f5]">

        <section className="w-full max-w-[560px] max-[768px]:max-w-[520px] max-[600px]:max-w-full min-h-full px-[65px] py-[65px] max-[768px]:px-10 max-[768px]:py-[55px] max-[600px]:px-[25px] max-[600px]:py-[45px] bg-white flex flex-col items-center justify-center">

          <span className="inline-block self-center px-[13px] py-1.5 rounded-[20px] bg-[#fff0e9] text-[#e84b0b] text-[10px] font-extrabold tracking-[0.5px] mb-5">
            ACCOUNT RECOVERY
          </span>

          <h1 className="w-full text-center text-[34px] max-[768px]:text-[30px] max-[600px]:text-[26px] max-[360px]:text-2xl font-black leading-[1.2] tracking-[-0.7px] mb-3">
            FORGOT PASSWORD?
          </h1>

          <p className="w-full text-center text-[#64748b] text-[15px] max-[600px]:text-sm leading-[1.7] mb-[35px]">
            Don't worry! Enter your registered email address.
            We'll send you a verification code to reset your password.
          </p>

          <form onSubmit={handleSubmit} noValidate className="w-full max-w-[390px] max-[600px]:max-w-full">

            {/* EMAIL */}
            <label
              className="block mb-3 mt-0 text-[11px] font-extrabold tracking-[0.5px] text-[#263449]"
              htmlFor="fp-email"
            >
              EMAIL ADDRESS
            </label>

            <div className="relative w-full mb-[25px]">

              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#94a3b8] flex items-center z-[1]">
                <EmailIcon />
              </span>

              <input
                id="fp-email"
                className="w-full h-[54px] max-[600px]:h-[52px] pl-[45px] pr-3.5 border border-[#dce1e8] rounded-lg bg-white text-[#172033] text-[15px] outline-none placeholder:text-[#9aa4b4] focus:border-[#ff571b] focus:shadow-[0_0_0_3px_rgba(255,87,27,0.08)] transition-[border-color,box-shadow] duration-200"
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
              <p className="mb-3.5 text-[#dc2626] text-[13px] text-center" role="alert">
                {error}
              </p>
            )}

            {/* SUCCESS */}
            {message && (
              <p className="mb-3.5 text-[#15803d] text-[13px] text-center" role="status">
                {message}
              </p>
            )}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              className="w-full h-[54px] max-[600px]:h-[52px] mt-[5px] border-none rounded-lg bg-[#ff571b] text-white text-sm font-extrabold tracking-[0.4px] cursor-pointer transition-[background,transform] duration-200 hover:bg-[#e94b0b] hover:-translate-y-px disabled:opacity-65 disabled:cursor-not-allowed disabled:transform-none"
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
            className="block mx-auto mt-[22px] border-none bg-transparent text-[#64748b] font-inherit text-[13px] font-semibold cursor-pointer hover:text-[#e94b0b] hover:underline"
            onClick={() => navigate("/login")}
          >
            ← Back to Login
          </button>

          {/* SECURITY */}
          <div className="w-full mt-[35px] flex items-center justify-center flex-wrap gap-3.5">
            <span className="flex items-center gap-[5px] text-[#64748b] text-[9px] font-extrabold tracking-[0.3px]">
              <ShieldIcon />
              SECURE ACCOUNT RECOVERY
            </span>
          </div>

        </section>

      </main>

      {/* FOOTER */}
      <footer className="min-h-12 px-8 py-3 max-[600px]:flex-col max-[600px]:text-center max-[600px]:p-[15px] flex items-center justify-between gap-[15px] bg-white text-[#8490a1] text-[10px]">
        <span>
          © {new Date().getFullYear()} Weekend Wheels Inc.
          All rights reserved. Built for two-wheel wanderers.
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
