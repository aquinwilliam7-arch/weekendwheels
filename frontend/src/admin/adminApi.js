import { toast } from "react-toastify";

export const API_BASE_URL = "http://localhost:5000/api";

export function getAdminToken() {
  return localStorage.getItem("adminToken");
}

export function clearAdminToken() {
  localStorage.removeItem("adminToken");
}

export async function parseJsonResponse(response) {
  const rawText = await response.text();
  try {
    return rawText ? JSON.parse(rawText) : {};
  } catch {
    if (rawText.trim().startsWith("<")) {
      throw new Error(
        `Server returned an HTML response (${response.status}) instead of JSON. Please restart the backend server to load the latest API routes.`
      );
    }
    throw new Error(`Invalid JSON response from server (${response.status}).`);
  }
}

export async function adminFetch(path, options = {}, navigate) {
  const token = getAdminToken();

  if (!token) {
    if (navigate) {
      toast.info("Please log in to access the Admin Panel.", {
        toastId: "admin-auth-required",
      });
      navigate("/admin/login", { replace: true });
    }
    throw new Error("Admin authentication required.");
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      ...(options.headers || {}),
    },
  });

  const data = await parseJsonResponse(response);

  if (response.status === 401 || response.status === 403) {
    clearAdminToken();
    toast.error(data.message || "Admin session expired. Please log in again.", {
      toastId: "admin-session-expired",
    });
    if (navigate) {
      navigate("/admin/login", { replace: true });
    }
    throw new Error(data.message || "Unauthorized");
  }

  if (!response.ok) {
    throw new Error(data.message || "Request failed.");
  }

  return data;
}
