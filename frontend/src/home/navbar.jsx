
import { useState } from "react";
import { Link } from "react-router-dom";
import { useCartWishlist } from "../context/CartWishlistContext";
import { useAuth } from "../context/authContext";

export default function Navbar() {
  const { cart, wishlist } = useCartWishlist();
  const { isAuthenticated: loggedIn, user } = useAuth();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState(null);

  const profileImageSrc = user?.profileImage || user?.avatar || null;
  const showProfileAvatar =
    loggedIn && Boolean(profileImageSrc) && failedAvatarUrl !== profileImageSrc;

  const iconClass =
    "w-[25px] h-[30px] flex items-center justify-center border-none bg-transparent cursor-pointer [&_svg]:w-[19px] [&_svg]:h-[19px] [&_svg]:fill-none [&_svg]:stroke-[#111111] [&_svg]:stroke-[1.5] [&_svg]:[stroke-linecap:round] [&_svg]:[stroke-linejoin:round]";
  const badgeClass =
    "absolute -top-1.5 -right-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#ff571b] text-white text-[10px] font-extrabold flex items-center justify-center box-border";

  return (
    <header className="w-full h-[68px] max-[600px]:h-[60px] px-[5%] max-[600px]:px-[18px] flex items-center justify-between bg-white relative z-10">
      <Link to="/home" className="flex flex-col no-underline text-[#111111]">
        <span className="text-[22px] max-[600px]:text-[17px] font-black tracking-[1px]">WEEKEND WHEELS</span>
        <span className="text-[8px] font-bold tracking-[1.5px]">RENT. RIDE. EXPLORE.</span>
      </Link>

      <nav className="flex items-center gap-[18px] max-[600px]:gap-2.5">
        {!loggedIn && (
          <Link
            to="/login"
            className="px-[18px] py-2.5 bg-[#111111] text-white text-[10px] font-bold no-underline tracking-[0.5px] hover:bg-[#ff571b]"
          >
            LOG IN
          </Link>
        )}

        {/* USER PROFILE */}
        <Link
          to="/profile"
          className={
            showProfileAvatar
              ? "w-[28px] h-[30px] flex items-center justify-center border-none bg-transparent cursor-pointer"
              : iconClass
          }
          aria-label="User Profile"
        >
          {showProfileAvatar ? (
            <img
              src={profileImageSrc}
              alt={user.fullName || "User Profile"}
              referrerPolicy="no-referrer"
              onError={() => setFailedAvatarUrl(profileImageSrc)}
              className="w-[26px] h-[26px] shrink-0 rounded-full object-cover border border-[#ffd5c5]"
            />
          ) : (
            <svg viewBox="0 0 24 24">
              <circle cx="12" cy="8" r="4" />
              <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
            </svg>
          )}
        </Link>

        {/* WISHLIST */}
        <Link
          to="/wishlist"
          className={`${iconClass} relative`}
          aria-label={`Wishlist, ${wishlist.length} items`}
        >
          <svg viewBox="0 0 24 24">
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
          </svg>

          {wishlist.length > 0 && (
            <span className={badgeClass}>
              {wishlist.length}
            </span>
          )}
        </Link>

        {/* SHOPPING CART */}
        <Link
          to="/cart"
          className={`${iconClass} relative`}
          aria-label={`Shopping Cart, ${cart.length} items`}
        >
          <svg viewBox="0 0 24 24">
            <path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 7H6" />
            <circle cx="10" cy="21" r="1" />
            <circle cx="18" cy="21" r="1" />
          </svg>

          {cart.length > 0 && (
            <span className={badgeClass}>
              {cart.length}
            </span>
          )}
        </Link>

        {/* NOTIFICATIONS */}
        <button className={iconClass} aria-label="Notifications">
          <svg viewBox="0 0 24 24">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10 21h4" />
          </svg>
        </button>
      </nav>
    </header>
  );
}
