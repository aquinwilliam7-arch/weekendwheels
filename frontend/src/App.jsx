
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./auth/login.jsx";
import OTP from "./auth/OTP.jsx";
import Registration from "./auth/registration.jsx";

import ForgotPassword from "./password/forgotPassword.jsx";
import VerifyResetOTP from "./password/verifyResetOTP.jsx";
import ResetPassword from "./password/resetPassword.jsx";

import PersonalProfile from "./profile/PersonalProfile";

import Home from "./home/home.jsx";
import AllBikes from "./bike/AllBikes.jsx";

import Cart from "./cart/Cart";

import { CartWishlistProvider } from "./context/CartWishlistContext";

import Wishlist from "./wishlist/Wishlist";

//admin
import AdminLogin from "./admin/AdminLogin";

export default function App() {
  return (
    <CartWishlistProvider>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        {/* Authentication */}
        <Route path="/login" element={<Login />} />
        <Route path="/otp" element={<OTP />} />
        <Route path="/register" element={<Registration />} />

        {/* Password Recovery */}
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/verify-reset-otp" element={<VerifyResetOTP />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Home */}
        <Route path="/home" element={<Home />} />

        {/* Profile */}
        <Route path="/profile" element={<PersonalProfile />} />

        {/* Bike Pages */}
        <Route path="/bikes" element={<AllBikes />} />

        {/* Unknown Routes */}
        <Route path="*" element={<Navigate to="/login" replace />} />

        {/* cart */}
        <Route path="/cart" element={<Cart />} />
        
        {/* wishlist */}
        <Route path="/wishlist" element={<Wishlist />} />


        {/* Admin */}
        <Route path="/admin/login" element={<AdminLogin />} />

      </Routes>
    </CartWishlistProvider>
  );
}
