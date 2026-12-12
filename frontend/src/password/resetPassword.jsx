
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";

const API_URL = "http://localhost:5000/api/auth";

export default function ResetPassword() {
  const location = useLocation();
  const navigate = useNavigate();

  const email = location.state?.email || "";
  const otp = location.state?.otp || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async (e) => {
    e.preventDefault();

    if (!email || !otp) {
      const msg = "Please verify your OTP first";
      setMessage(msg);
      toast.error(msg);
      return;
    }

    if (newPassword.length < 8) {
      const msg = "Password must contain at least 8 characters";
      setMessage(msg);
      toast.error(msg);
      return;
    }

    if (newPassword !== confirmPassword) {
      const msg = "Passwords do not match";
      setMessage(msg);
      toast.error(msg);
      return;
    }

    try {
      setLoading(true);
      setMessage("");

      const response = await fetch(`${API_URL}/reset-password`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email,
          otp,
          newPassword,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Password reset failed");
      }

      toast.success("Password reset successfully!");
      navigate("/login");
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
        <h2 className="mb-3 text-[#222222] text-[28px] max-[480px]:text-2xl font-bold text-center">
          Reset Password
        </h2>

        <p className="mb-[30px] text-[#777777] text-sm leading-[1.6] text-center">
          Create a new password for your account.
        </p>

        <form onSubmit={handleResetPassword} className="flex flex-col">
          <label
            htmlFor="new-password"
            className="mb-[10px] text-[#333333] text-sm font-semibold"
          >
            New Password
          </label>

          <input
            id="new-password"
            type="password"
            placeholder="Enter new password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full mb-[22px] px-4 py-3.5 border border-[#dddddd] rounded-[7px] outline-none text-sm transition-[border-color] duration-200 focus:border-[#f97316] placeholder:text-[#aaaaaa]"
          />

          <label
            htmlFor="confirm-password"
            className="mb-[10px] text-[#333333] text-sm font-semibold"
          >
            Confirm Password
          </label>

          <input
            id="confirm-password"
            type="password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full mb-[22px] px-4 py-3.5 border border-[#dddddd] rounded-[7px] outline-none text-sm transition-[border-color] duration-200 focus:border-[#f97316] placeholder:text-[#aaaaaa]"
          />

          {message && (
            <p className="mb-[15px] text-[#dc2626] text-[13px] text-center">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full mt-[5px] p-3.5 border-none rounded-[7px] bg-[#f97316] text-white text-[15px] font-semibold cursor-pointer transition-colors duration-200 hover:bg-[#ea580c] disabled:bg-[#cccccc] disabled:cursor-not-allowed"
          >
            {loading ? "Updating..." : "Reset Password"}
          </button>
        </form>

        <button
          type="button"
          className="block mx-auto mt-5 px-[15px] py-2 border-none bg-transparent text-[#666666] text-sm cursor-pointer hover:text-[#f97316]"
          onClick={() => navigate("/login")}
        >
          Back to Login
        </button>
      </div>
    </div>
  );
}
