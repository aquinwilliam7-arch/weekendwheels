
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/authContext";

const API_URL = "http://localhost:5000/api/auth";

export default function GoogleCompleteProfile() {
  const location = useLocation();
  const navigate = useNavigate();
  const { login } = useAuth();

  const onboardingToken = location.state?.onboardingToken;
  const redirectTo = location.state?.redirectTo || "/home";
  const bookingState = location.state?.bookingState || undefined;

  const [phone, setPhone] = useState("");
  const [dob, setDob] = useState("");
  const [drivingLicence, setDrivingLicence] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!onboardingToken) {
      const msg = "Your Google session has expired. Please try again.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!/^[0-9]{10}$/.test(phone)) {
      const msg = "Please enter a valid 10-digit phone number.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!dob) {
      const msg = "Please select your date of birth.";
      setError(msg);
      toast.error(msg);
      return;
    }

    if (!drivingLicence.trim()) {
      const msg = "Please enter your driving licence number.";
      setError(msg);
      toast.error(msg);
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/google/complete-profile`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            onboardingToken,
            phone,
            dob,
            drivingLicence: drivingLicence.trim().toUpperCase(),
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Profile completion failed.");
      }

      if (data.token) {
        login(data.token, data.user);
        toast.success("Profile completed! Signed in successfully.");
        navigate(redirectTo, { replace: true, state: bookingState });
      } else {
        throw new Error("Authentication token was not received.");
      }
    } catch (err) {
      setError(err.message);
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-[25px] bg-[#f5f5f6] font-sans">
      <div className="w-full max-w-[460px] p-[35px] max-[480px]:px-5 max-[480px]:py-[25px] bg-white rounded-[14px] shadow-[0_5px_25px_rgba(0,0,0,0.08)]">
        <h1 className="mb-[10px] text-[#172033] text-[26px] font-bold text-center">
          Complete Your Profile
        </h1>

        <p className="mb-7 text-[#777] text-sm text-center">
          Just a few more details before you start your ride!
        </p>

        <form onSubmit={handleSubmit} className="flex flex-col">
          <label className="mb-2 text-[#172033] text-sm font-semibold">
            Phone Number
          </label>
          <input
            type="tel"
            placeholder="Enter 10-digit phone number"
            value={phone}
            onChange={(e) =>
              setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))
            }
            className="w-full h-[46px] mb-5 px-3 border border-[#d8dce3] rounded-[7px] outline-none text-sm focus:border-[#f47721]"
            required
          />

          <label className="mb-2 text-[#172033] text-sm font-semibold">
            Date of Birth
          </label>
          <input
            type="date"
            value={dob}
            onChange={(e) => setDob(e.target.value)}
            max={new Date().toISOString().split("T")[0]}
            className="w-full h-[46px] mb-5 px-3 border border-[#d8dce3] rounded-[7px] outline-none text-sm focus:border-[#f47721]"
            required
          />

          <label className="mb-2 text-[#172033] text-sm font-semibold">
            Driving Licence Number
          </label>
          <input
            type="text"
            placeholder="Enter driving licence number"
            value={drivingLicence}
            onChange={(e) => setDrivingLicence(e.target.value.toUpperCase())}
            className="w-full h-[46px] mb-5 px-3 border border-[#d8dce3] rounded-[7px] outline-none text-sm focus:border-[#f47721]"
            required
          />

          {error && <p className="mb-3 text-[#dc2626] text-[13px]">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="h-12 mt-2 border-none rounded-[7px] bg-[#f47721] text-white text-[15px] font-semibold cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? "Please wait..." : "Complete Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
