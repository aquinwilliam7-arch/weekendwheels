
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const API_URL = "http://localhost:5000/api/auth";

export default function AdminResetPassword() {
  const navigate = useNavigate();
  const location = useLocation();

  const email = location.state?.email || "";
  const otp = location.state?.otp || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");

    if (newPassword.length < 8) {
      const msg = "Password must contain at least 8 characters";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = "Passwords do not match";
      setError(msg);
      toast.error(msg);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/admin/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            otp,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password reset failed");
      }

      toast.success("Admin password reset successfully!");
      navigate("/admin/login", { replace: true });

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
  const inputClass =
    "w-full h-12 px-3.5 border border-[#ddd] rounded-md outline-none text-[13px] box-border focus:border-[#ff571b]";

  if (!email || !otp) {
    return (
      <div className={pageClass}>
        <div className={`${cardClass} text-center`}>
          <h2 className="text-[22px] font-bold text-[#222] mb-2">Verification required</h2>
          <p className="text-[13px] text-[#888] leading-[1.6] mb-[30px]">Please verify your OTP again.</p>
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

        <h1 className="text-[25px] font-bold text-[#222] text-center mb-2.5">Reset Password</h1>

        <p className="text-[13px] text-[#888] text-center leading-[1.6] mb-[30px]">
          Create a new password for your admin account.
        </p>

        <form onSubmit={handleSubmit}>
          <label className="block text-[13px] font-bold text-[#333] mb-[9px]">New Password</label>

          <input
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className={inputClass}
            required
          />

          <label className="block text-[13px] font-bold text-[#333] mt-[18px] mb-[9px]">
            Confirm Password
          </label>

          <input
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className={inputClass}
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
            {loading ? "RESETTING..." : "RESET PASSWORD"}
          </button>
        </form>

      </div>
    </div>
  );
}
