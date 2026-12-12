import { Routes, Route, Navigate } from "react-router-dom";
import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import Login from "./auth/login.jsx";
import OTP from "./auth/OTP.jsx";
import Registration from "./auth/registration.jsx";

import ForgotPassword from "./password/forgotPassword.jsx";
import VerifyResetOTP from "./password/verifyResetOTP.jsx";
import ResetPassword from "./password/resetPassword.jsx";

import PersonalProfile from "./profile/PersonalProfile";

import Home from "./home/home.jsx";
import AllBikes from "./bike/AllBikes.jsx";
import BikeDetails from "./bike/BikeDetails.jsx";

import Cart from "./cart/Cart";
import BookingCheckout from "./booking/BookingCheckout";
import MyBookings from "./profile/MyBookings";

import { AuthProvider } from "./context/AuthProvider";
import { CartWishlistProvider } from "./context/CartWishlistContext";
import { ModalProvider } from "./context/ModalProvider";
import {
  AdminProtectedRoute,
  AdminPublicRoute,
  ProtectedRoute,
  PublicRoute,
} from "./components/ProtectedRoute";

import Wishlist from "./wishlist/Wishlist";
import GoogleCompleteProfile from "./auth/GoogleCompleteProfile";

// Admin
import AdminLogin from "./admin/AdminLogin";
import AdminForgotPassword from "./admin/AdminForgotPassword";
import AdminVerifyForgotOTP from "./admin/AdminVerifyForgotOTP";
import AdminResetPassword from "./admin/AdminResetPassword";
import AdminDashboard from "./admin/AdminDashboard";
import AdminUsers from "./admin/pages/Users";
import AdminUserDetails from "./admin/pages/AdminUserDetails";
import AdminBookings from "./admin/pages/Bookings";
import AdminBikes from "./admin/pages/Bikes";
import AdminBikeDetails from "./admin/pages/AdminBikeDetails";
import AdminCoupons from "./admin/pages/Coupons";

export default function App() {
  return (
    <AuthProvider>
      <ModalProvider>
        <CartWishlistProvider>
          <ToastContainer
            position="top-right"
            autoClose={3000}
            hideProgressBar={false}
            newestOnTop
            closeOnClick
            pauseOnHover
            theme="light"
          />
          <Routes>
            <Route path="/" element={<Navigate to="/home" replace />} />

            {/* Public Client Auth Routes (redirect to /home when authenticated) */}
            <Route element={<PublicRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/otp" element={<OTP />} />
              <Route path="/register" element={<Registration />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/verify-reset-otp" element={<VerifyResetOTP />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route
                path="/google-complete-profile"
                element={<GoogleCompleteProfile />}
              />
            </Route>

            {/* Protected Client Routes (redirect to /login when unauthenticated) */}
            <Route element={<ProtectedRoute />}>
              <Route path="/home" element={<Home />} />
              <Route path="/profile" element={<PersonalProfile />} />
              <Route path="/profile/bookings" element={<MyBookings />} />
              <Route path="/bikes" element={<AllBikes />} />
              <Route path="/bikes/:id" element={<BikeDetails />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/booking" element={<BookingCheckout />} />
              <Route path="/wishlist" element={<Wishlist />} />
            </Route>

            {/* Admin Public Auth Routes */}
            <Route element={<AdminPublicRoute />}>
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route
                path="/admin/forgot-password"
                element={<AdminForgotPassword />}
              />
              <Route
                path="/admin/verify-forgot-otp"
                element={<AdminVerifyForgotOTP />}
              />
              <Route
                path="/admin/reset-password"
                element={<AdminResetPassword />}
              />
            </Route>

            {/* Protected Admin Routes */}
            <Route element={<AdminProtectedRoute />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/users" element={<AdminUsers />} />
              <Route path="/admin/users/:userId" element={<AdminUserDetails />} />
              <Route path="/admin/bookings" element={<AdminBookings />} />
              <Route path="/admin/orders" element={<AdminBookings />} />
              <Route path="/admin/bikes" element={<AdminBikes />} />
              <Route path="/admin/bikes/:bikeId" element={<AdminBikeDetails />} />
              <Route path="/admin/coupons" element={<AdminCoupons />} />
            </Route>

            {/* Unknown Routes */}
            <Route path="*" element={<Navigate to="/home" replace />} />
          </Routes>
        </CartWishlistProvider>
      </ModalProvider>
    </AuthProvider>
  );
}
