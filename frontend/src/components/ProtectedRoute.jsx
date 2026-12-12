import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../context/authContext";
import { getAdminToken } from "../admin/adminApi";

export function ProtectedRoute() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export function PublicRoute() {
  const { isAuthenticated } = useAuth();
  const location = useLocation();

  // Allow admin OTP verification even if a rider session exists separately
  if (location.pathname === "/otp" && location.state?.purpose === "admin") {
    return <Outlet />;
  }

  if (isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return <Outlet />;
}

export function AdminProtectedRoute() {
  const adminToken = getAdminToken();

  if (!adminToken) {
    return <Navigate to="/admin/login" replace />;
  }

  return <Outlet />;
}

export function AdminPublicRoute() {
  const adminToken = getAdminToken();

  if (adminToken) {
    return <Navigate to="/admin/dashboard" replace />;
  }

  return <Outlet />;
}
