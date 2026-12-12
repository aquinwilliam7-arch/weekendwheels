
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const API_URL = "http://localhost:5000/api/auth";

export default function AdminForgotPassword() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!email.trim()) {
      const msg = "Please enter your admin email";
      setError(msg);
      toast.error(msg);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/admin/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email: email.trim() }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Unable to send OTP");
      }

      setMessage(data.message);
      toast.success(data.message || "OTP sent to your admin email");

      // Navigate to Admin OTP Verification
      navigate("/admin/verify-forgot-otp", {
        state: { email: email.trim() },
      });

    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f5f5f5] flex justify-center items-center p-[25px] font-sans">
      <div className="w-full max-w-[440px] bg-white p-[45px] max-[480px]:px-[22px] max-[480px]:py-[30px] rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.08)]">

        <div className="text-center mb-[35px]">
          <h2 className="text-[22px] font-black text-[#171717] m-0">WEEKEND WHEELS</h2>
          <span className="inline-block mt-[7px] text-[#ff571b] text-[11px] font-extrabold tracking-[3px]">
            ADMIN PANEL
          </span>
        </div>

        <h1 className="text-[25px] font-bold text-[#222] text-center mb-2.5">Forgot Password?</h1>

        <p className="text-[13px] text-[#888] text-center leading-[1.6] mb-[30px]">
          Enter your admin email to receive a password reset OTP.
        </p>

        <form onSubmit={handleSubmit}>
          <label className="block text-[13px] font-bold text-[#333] mb-[9px]">Admin Email</label>

          <input
            type="email"
            placeholder="Enter admin email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full h-12 px-3.5 border border-[#ddd] rounded-md outline-none text-[13px] box-border focus:border-[#ff571b]"
            required
          />

          {error && (
            <div className="text-xs mt-3 text-[#dc2626]">
              {error}
            </div>
          )}

          {message && (
            <div className="text-xs mt-3 text-[#15803d]">
              {message}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[49px] bg-[#ff571b] text-white border-none rounded-md text-xs font-extrabold tracking-[1px] cursor-pointer mt-[22px] hover:not-disabled:bg-[#e84912] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "SENDING..." : "SEND OTP"}
          </button>
        </form>

        <button
          type="button"
          className="block mx-auto mt-[22px] border-none bg-transparent text-[#555] text-xs cursor-pointer hover:text-[#ff571b]"
          onClick={() => navigate("/admin/login")}
        >
          ← Back to Admin Login
        </button>

      </div>
    </div>
  );
}
