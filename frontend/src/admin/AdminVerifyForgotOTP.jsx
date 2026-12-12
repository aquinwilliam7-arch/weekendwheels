
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const API_URL = "http://localhost:5000/api/auth";

export default function AdminVerifyForgotOTP() {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || "";

  const [otp, setOtp] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (!/^\d{6}$/.test(otp)) {
      const msg = "Please enter a valid 6-digit OTP";
      setError(msg);
      toast.error(msg);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/admin/verify-forgot-password-otp`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ email, otp }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "OTP verification failed");
      }

      toast.success("OTP verified! Create a new admin password.");
      navigate("/admin/reset-password", {
        state: { email, otp },
      });

    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  const pageClass =
    "min-h-screen bg-[#f5f5f5] flex justify-center items-center p-[25px] font-sans";
  const cardClass =
    "w-full max-w-[440px] bg-white p-[45px] max-[480px]:px-[22px] max-[480px]:py-[30px] rounded-xl shadow-[0_10px_40px_rgba(0,0,0,0.08)]";

  if (!email) {
    return (
      <div className={pageClass}>
        <div className={`${cardClass} text-center`}>
          <h2 className="text-[22px] font-bold text-[#222] mb-2">Email not found</h2>
          <p className="text-[13px] text-[#888] leading-[1.6] mb-[30px]">
            Please start the forgot password process again.
          </p>
          <button
            onClick={() => navigate("/admin/forgot-password")}
            className="w-full h-[49px] bg-[#ff571b] text-white border-none rounded-md text-xs font-extrabold tracking-[1px] cursor-pointer hover:bg-[#e84912]"
          >
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={pageClass}>
      <div className={cardClass}>

        <div className="text-center mb-[35px]">
          <h2 className="text-[22px] font-black text-[#171717] m-0">WEEKEND WHEELS</h2>
          <span className="inline-block mt-[7px] text-[#ff571b] text-[11px] font-extrabold tracking-[3px]">
            ADMIN PANEL
          </span>
        </div>

        <h1 className="text-[25px] font-bold text-[#222] text-center mb-2.5">Verify OTP</h1>

        <p className="text-[13px] text-[#888] text-center leading-[1.6] mb-[30px]">
          Enter the 6-digit OTP sent to your admin email.
        </p>

        <form onSubmit={handleSubmit}>
          <label className="block text-[13px] font-bold text-[#333] mb-[9px]">Enter OTP</label>

          <input
            type="text"
            placeholder="Enter 6-digit OTP"
            value={otp}
            onChange={(e) =>
              setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
            }
            maxLength={6}
            className="w-full h-12 px-3.5 border border-[#ddd] rounded-md outline-none text-[13px] box-border focus:border-[#ff571b]"
            required
          />

          {error && (
            <div className="text-xs mt-3 text-[#dc2626]">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full h-[49px] bg-[#ff571b] text-white border-none rounded-md text-xs font-extrabold tracking-[1px] cursor-pointer mt-[22px] hover:not-disabled:bg-[#e84912] disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "VERIFYING..." : "VERIFY OTP"}
          </button>
        </form>

        <button
          type="button"
          className="block mx-auto mt-[22px] border-none bg-transparent text-[#555] text-xs cursor-pointer hover:text-[#ff571b]"
          onClick={() => navigate("/admin/forgot-password")}
        >
          ← Back
        </button>

      </div>
    </div>
  );
}
