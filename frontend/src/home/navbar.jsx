
import { Link } from "react-router-dom";
import { useCartWishlist } from "../context/CartWishlistContext";
import "../style/home/navbar.css";

export default function Navbar() {
  const { cart, wishlist } = useCartWishlist();

  return (
    <header className="ww-navbar">
      <Link to="/home" className="ww-logo">
        <span className="ww-logo-name">WEEKEND WHEELS</span>
        <span className="ww-logo-tag">RENT. RIDE. EXPLORE.</span>
      </Link>

      <nav className="ww-nav-actions">
        <Link to="/login" className="ww-login-btn">
          LOG IN
        </Link>

        {/* USER PROFILE */}
        <Link
          to="/profile"
          className="ww-nav-icon"
          aria-label="User Profile"
        >
          <svg viewBox="0 0 24 24">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" />
          </svg>
        </Link>

        {/* WISHLIST */}
        <Link
          to="/wishlist"
          className="ww-nav-icon ww-count-icon"
          aria-label={`Wishlist, ${wishlist.length} items`}
        >
          <svg viewBox="0 0 24 24">
            <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
          </svg>

          {wishlist.length > 0 && (
            <span className="ww-icon-count">
              {wishlist.length}
            </span>
          )}
        </Link>

        {/* SHOPPING CART */}
        <Link
          to="/cart"
          className="ww-nav-icon ww-count-icon"
          aria-label={`Shopping Cart, ${cart.length} items`}
        >
          <svg viewBox="0 0 24 24">
            <path d="M3 3h2l2.4 12.2a2 2 0 0 0 2 1.6h8.8a2 2 0 0 0 2-1.6L22 7H6" />
            <circle cx="10" cy="21" r="1" />
            <circle cx="18" cy="21" r="1" />
          </svg>

          {cart.length > 0 && (
            <span className="ww-icon-count">
              {cart.length}
            </span>
          )}
        </Link>

        {/* NOTIFICATIONS */}
        <button className="ww-nav-icon" aria-label="Notifications">
          <svg viewBox="0 0 24 24">
            <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
            <path d="M10 21h4" />
          </svg>
        </button>
      </nav>
    </header>
  );
}
