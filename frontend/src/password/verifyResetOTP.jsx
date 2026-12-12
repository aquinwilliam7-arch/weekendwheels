
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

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
      const msg = "Please enter a valid 6-digit OTP";
      setMessage(msg);
      toast.error(msg);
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

      toast.success("OTP verified! Create your new password.");
      navigate("/reset-password", {
        state: { email, otp },
      });
    } catch (error) {
      setMessage(error.message);
      toast.error(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-5 py-[30px] bg-[#f8f8f8]">
      <div className="w-full max-w-[450px] px-[35px] py-[45px] max-[480px]:px-[22px] max-[480px]:py-[35px] bg-white rounded-xl shadow-[0_4px_20px_rgba(0,0,0,0.08)]">
        <h2 className="mb-[15px] text-[#222222] text-[28px] max-[480px]:text-2xl font-bold text-center">
          Verify Your OTP
        </h2>

        <p className="mb-[30px] text-[#777777] text-sm leading-[1.6] text-center [overflow-wrap:anywhere]">
          Enter the 6-digit verification code sent to
          <strong className="text-[#333333]"> {email}</strong>
        </p>

        <form onSubmit={handleVerifyOTP} className="flex flex-col">
          <label
            htmlFor="reset-otp"
            className="mb-[10px] text-[#333333] text-sm font-semibold"
          >
            Verification Code
          </label>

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
            className="w-full px-4 py-3.5 border border-[#dddddd] rounded-[7px] outline-none text-lg tracking-[5px] text-center transition-[border-color] duration-200 focus:border-[#f97316] placeholder:text-[#aaaaaa] placeholder:text-sm placeholder:tracking-normal"
          />

          {message && (
            <p className="mt-3 text-[#dc2626] text-[13px] text-center">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || !email}
            className="w-full mt-[25px] p-3.5 border-none rounded-[7px] bg-[#f97316] text-white text-[15px] font-semibold cursor-pointer transition-colors duration-200 hover:bg-[#ea580c] disabled:bg-[#cccccc] disabled:cursor-not-allowed"
          >
            {loading ? "Verifying..." : "Verify OTP"}
          </button>
        </form>

        <button
          type="button"
          className="block mx-auto mt-5 px-[15px] py-2 border-none bg-transparent text-[#666666] text-sm cursor-pointer hover:text-[#f97316]"
          onClick={() => navigate("/forgot-password")}
        >
          Back
        </button>
      </div>
    </div>
  );
}
