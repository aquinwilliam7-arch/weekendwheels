import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { useAuth } from "../context/authContext";

const MAX_AVATAR_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
]);
const ALLOWED_IMAGE_EXTENSIONS = /\.(jpg|jpeg|png|webp)$/i;

function getInitials(name) {
  if (!name) return "WW";
  const parts = String(name).trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(dateValue) {
  if (!dateValue) return "Not provided";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "Not provided";
  return date.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export default function PersonalProfile() {
  const navigate = useNavigate();
  const { user, token, loading, logout, refreshUser, updateUser } = useAuth();

  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleOpenFilePicker = () => {
    if (isUploading) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const mime = String(file.type || "").toLowerCase();
    const isValidType =
      ALLOWED_IMAGE_TYPES.has(mime) &&
      ALLOWED_IMAGE_EXTENSIONS.test(file.name || "");

    if (!isValidType) {
      const msg = "Only JPG, JPEG, PNG, and WEBP images are allowed.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      const msg = "Image size must be 5 MB or less.";
      setUploadError(msg);
      toast.error(msg);
      return;
    }

    setUploadError("");
    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleCancelUpload = () => {
    if (isUploading) return;
    setSelectedFile(null);
    setPreviewUrl("");
    setUploadError("");
  };

  const handleSaveAvatar = async () => {
    if (!selectedFile || isUploading) return;

    const authToken = token || localStorage.getItem("token");
    if (!authToken) {
      toast.error("Please log in again to update your profile picture.");
      return;
    }

    setIsUploading(true);
    setUploadError("");

    try {
      const formData = new FormData();
      formData.append("image", selectedFile);

      const response = await fetch(
        "http://localhost:5000/api/user/upload-profile-image",
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${authToken}`,
          },
          body: formData,
        }
      );

      const data = await response.json().catch(() => ({}));

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Failed to upload profile picture.");
      }

      if (data.user) {
        updateUser(data.user);
      } else {
        await refreshUser();
      }

      setFailedAvatarUrl(null);
      setSelectedFile(null);
      setPreviewUrl("");
      toast.success("Profile picture updated successfully.");
    } catch (err) {
      const msg = err.message || "Failed to upload profile picture.";
      setUploadError(msg);
      toast.error(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleLogout = () => {
    logout();
    toast.info("Logged out successfully.");
    navigate("/login", { replace: true });
  };

  const navItemClass =
    "flex items-center gap-3 px-[13px] py-3.5 mb-1.5 rounded-lg no-underline text-[#586273] text-[13px] font-semibold transition-all duration-200 hover:bg-[#fff0e9] hover:text-[#ff571b] [&_span]:text-lg";
  const cardClass =
    "w-full bg-white border border-[#e9edf2] rounded-xl p-[30px] min-[1500px]:p-[38px] max-[900px]:p-[23px] max-[650px]:p-5 mb-6";
  const cardHeadingClass =
    "flex max-[650px]:flex-col items-center max-[650px]:items-start justify-between gap-[15px] mb-[30px]";
  const editBtnClass =
    "px-[18px] py-[11px] bg-[#fff0e9] text-[#ff571b] border border-[#ffd5c5] rounded-md text-[11px] font-extrabold cursor-pointer transition-all duration-200 hover:bg-[#ff571b] hover:text-white";
  const detailsGridClass =
    "grid grid-cols-2 max-[650px]:grid-cols-1 gap-x-[45px] gap-y-[30px] max-[900px]:gap-[25px] max-[650px]:gap-[22px]";
  const detailLabelClass =
    "block mb-2.5 text-[#929aa7] text-[10px] font-extrabold tracking-[1px]";
  const detailValueClass =
    "m-0 text-[#172033] text-[15px] font-bold [overflow-wrap:anywhere]";

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f5f8] font-inter p-6">
        <div className="bg-white border border-[#e9edf2] rounded-xl px-8 py-6 text-sm font-semibold text-[#586273]">
          Loading your profile...
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f3f5f8] font-inter p-6">
        <div className="w-full max-w-[440px] bg-white border border-[#e9edf2] rounded-xl p-8 text-center">
          <span className="inline-block px-3 py-1.5 bg-[#fff0e9] text-[#ff571b] rounded text-[10px] font-extrabold tracking-[1px] mb-3">
            SESSION CHECK
          </span>
          <h2 className="text-xl font-extrabold text-[#172033] mb-2">
            Unable to Load Profile
          </h2>
          <p className="text-sm text-[#7b8493] mb-6">
            Could not fetch your profile details right now. Please try again or log in again.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={refreshUser}
              className="px-5 py-3 bg-[#ff571b] text-white border-none rounded-md text-xs font-extrabold cursor-pointer hover:bg-[#e84912]"
            >
              RETRY
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="px-5 py-3 bg-white border border-[#d8dce3] text-[#172033] rounded-md text-xs font-bold cursor-pointer hover:bg-[#f8f9fa]"
            >
              LOG OUT
            </button>
          </div>
        </div>
      </div>
    );
  }

  const initials = getInitials(user.fullName);
  const isGoogleUser = Boolean(user.googleId);
  const currentProfileImage = user.profileImage || user.avatar || null;
  const displayedAvatar = previewUrl || currentProfileImage;
  const showAvatarImage =
    Boolean(displayedAvatar) &&
    (Boolean(previewUrl) || failedAvatarUrl !== displayedAvatar);

  return (
    <div className="w-full max-w-none min-h-screen m-0 p-[30px] min-[1500px]:px-[50px] min-[1500px]:py-10 max-[900px]:p-5 max-[650px]:p-[15px] grid grid-cols-[280px_minmax(0,1fr)] min-[1500px]:grid-cols-[300px_minmax(0,1fr)] max-[900px]:grid-cols-[230px_minmax(0,1fr)] max-[650px]:grid-cols-1 gap-7 min-[1500px]:gap-[35px] max-[900px]:gap-[18px] bg-[#f3f5f8] font-inter">

      {/* Sidebar */}
      <aside className="w-full bg-white border border-[#e9edf2] rounded-[14px] px-[18px] py-[25px] h-fit">
        <div className="text-center pb-7 border-b border-[#edf0f3]">
          <div className="relative w-[85px] h-[85px] sm:w-[92px] sm:h-[92px] mx-auto mb-[15px]">
            {showAvatarImage ? (
              <img
                src={displayedAvatar}
                alt={user.fullName}
                referrerPolicy="no-referrer"
                onError={() => setFailedAvatarUrl(displayedAvatar)}
                className="w-full h-full rounded-full object-cover border-2 border-[#fff0e9]"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center bg-[#fff0e9] text-[#ff571b] rounded-full text-[28px] font-extrabold">
                {initials}
              </div>
            )}

            <button
              type="button"
              onClick={handleOpenFilePicker}
              disabled={isUploading}
              aria-label="Edit profile photo"
              title="Edit profile photo"
              className="absolute bottom-0 right-0 w-7 h-7 rounded-full bg-[#ff571b] text-white border-2 border-white flex items-center justify-center shadow-sm cursor-pointer transition-all duration-200 hover:bg-[#e84912] disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <svg
                viewBox="0 0 24 24"
                className="w-3.5 h-3.5 fill-none stroke-current stroke-2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                <circle cx="12" cy="13" r="4" />
              </svg>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>

          {previewUrl && selectedFile && (
            <div className="mb-4">
              <p className="m-0 mb-2 text-[11px] font-semibold text-[#586273]">
                Preview ready &bull; {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleSaveAvatar}
                  disabled={isUploading}
                  className="px-3.5 py-1.5 bg-[#ff571b] text-white border-none rounded-md text-[11px] font-extrabold cursor-pointer transition-all duration-200 hover:bg-[#e84912] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {isUploading ? "Saving..." : "Save"}
                </button>
                <button
                  type="button"
                  onClick={handleCancelUpload}
                  disabled={isUploading}
                  className="px-3.5 py-1.5 bg-[#fff0e9] text-[#ff571b] border border-[#ffd5c5] rounded-md text-[11px] font-extrabold cursor-pointer transition-all duration-200 hover:bg-[#ffe3d6] disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {uploadError && (
            <p className="m-0 mb-3 text-[11px] font-semibold text-red-600">
              {uploadError}
            </p>
          )}

          <h3 className="mt-0 mb-[7px] text-[19px] font-bold text-[#172033]">
            {user.fullName}
          </h3>
          <p className="mt-0 mb-[13px] text-[#7b8493] text-[13px] [overflow-wrap:anywhere]">
            {user.email}
          </p>

          <div className="flex flex-wrap justify-center gap-2">
            <span className="inline-block px-[13px] py-[7px] bg-[#e9f8ef] text-[#18864b] rounded-[20px] text-[10px] font-extrabold tracking-[0.7px]">
              {user.isEmailVerified ? "VERIFIED RIDER" : "RIDER"}
            </span>

            {isGoogleUser && (
              <span className="inline-block px-[11px] py-[7px] bg-[#eef4ff] text-[#1d4ed8] rounded-[20px] text-[10px] font-extrabold tracking-[0.7px]">
                GOOGLE ACCOUNT
              </span>
            )}
          </div>
        </div>

        <div className="pt-[25px]">
          <p className="mt-0 mb-[15px] ml-2.5 text-[#9aa2af] text-[10px] font-extrabold tracking-[1px]">
            ACCOUNT NAVIGATION
          </p>

          <Link to="/home" className={navItemClass}>
            <span>⌂</span> Back to Home
          </Link>

          <Link
            to="/profile"
            className={`${navItemClass} bg-[#fff0e9] text-[#ff571b]`}
          >
            <span>♙</span> Personal Profile
          </Link>

          <Link to="/profile/bookings" className={navItemClass}>
            <span>▤</span> My Bookings
          </Link>

          <Link to="/bikes" className={navItemClass}>
            <span>▣</span> Explore Bikes
          </Link>

          <Link to="/wishlist" className={navItemClass}>
            <span>♡</span> Wishlist
          </Link>

          <Link to="/cart" className={navItemClass}>
            <span>🛒</span> Rental Cart
          </Link>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full text-left border-none bg-transparent cursor-pointer flex items-center gap-3 px-[13px] py-3.5 mt-[25px] mb-1.5 rounded-lg text-[#e34b4b] text-[13px] font-semibold transition-all duration-200 hover:bg-[#fff0e9] hover:text-[#ff571b] [&_span]:text-lg"
          >
            <span>↪</span> Log Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="w-full min-w-0">

        <div className="flex max-[650px]:flex-col items-center max-[650px]:items-start justify-between gap-5 mb-7">
          <div>
            <span className="inline-block px-3 py-[7px] bg-[#fff0e9] text-[#ff571b] rounded-[5px] text-[10px] font-extrabold tracking-[1px]">
              ACCOUNT SETTINGS
            </span>
            <h1 className="mt-[13px] mb-2 text-[#172033] text-[clamp(25px,2.5vw,34px)] font-black tracking-[0.5px]">
              PERSONAL PROFILE
            </h1>
            <p className="m-0 text-[#7b8493] text-sm">
              Manage your personal information and account details.
            </p>
          </div>

          <span className="shrink-0 px-4 py-[11px] bg-[#e9f8ef] text-[#18864b] rounded-[7px] text-[11px] font-extrabold">
            ● ACCOUNT ACTIVE
          </span>
        </div>

        {/* Profile Information */}
        <section className={cardClass}>
          <div className={cardHeadingClass}>
            <div>
              <h2 className="mt-0 mb-2 text-[#172033] text-[19px] font-extrabold">Personal Information</h2>
              <p className="m-0 text-[#929aa7] text-[13px]">Your registered rider and Google account details.</p>
            </div>

            <Link to="/profile/bookings" className={`${editBtnClass} no-underline`}>
              MY BOOKINGS →
            </Link>
          </div>

          <div className={detailsGridClass}>
            <div>
              <label className={detailLabelClass}>FULL NAME</label>
              <p className={detailValueClass}>{user.fullName || "Not provided"}</p>
            </div>

            <div>
              <label className={detailLabelClass}>EMAIL ADDRESS</label>
              <p className={detailValueClass}>{user.email || "Not provided"}</p>
            </div>

            <div>
              <label className={detailLabelClass}>PHONE NUMBER</label>
              <p className={detailValueClass}>{user.phone || "Not provided"}</p>
            </div>

            <div>
              <label className={detailLabelClass}>DATE OF BIRTH</label>
              <p className={detailValueClass}>{formatDate(user.dob)}</p>
            </div>

            <div>
              <label className={detailLabelClass}>DRIVING LICENCE NUMBER</label>
              <p className={detailValueClass}>{user.drivingLicence || "Not provided"}</p>
            </div>

            <div>
              <label className={detailLabelClass}>AUTHENTICATION METHOD</label>
              <p className={detailValueClass}>
                {isGoogleUser ? "Google Authentication" : "Email & Password"}
              </p>
            </div>
          </div>
        </section>

        {/* Account Information */}
        <section className={cardClass}>
          <h2 className="mt-0 mb-5 text-[#172033] text-[19px] font-extrabold">Account Information</h2>

          <div className={detailsGridClass}>
            <div>
              <label className={detailLabelClass}>ACCOUNT TYPE</label>
              <p className={detailValueClass}>
                {user.role === "admin"
                  ? "Admin"
                  : user.studentRider
                  ? "Student Rider"
                  : "Rider"}
              </p>
            </div>

            <div>
              <label className={detailLabelClass}>ACCOUNT STATUS</label>
              <p className="m-0 text-[#18864b] text-[15px] font-bold [overflow-wrap:anywhere]">
                {user.isEmailVerified ? "Verified & Active" : "Active"}
              </p>
            </div>

            <div>
              <label className={detailLabelClass}>GOOGLE ACCOUNT LINKED</label>
              <p className={detailValueClass}>
                {isGoogleUser ? "Connected" : "Not linked"}
              </p>
            </div>

            <div>
              <label className={detailLabelClass}>MEMBER SINCE</label>
              <p className={detailValueClass}>{formatDate(user.createdAt)}</p>
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}
