import { useCallback, useEffect, useState } from "react";
import { AuthContext } from "./authContext";
import {
  AUTH_CHANGE_EVENT,
  clearAuthToken,
  getAuthToken,
  setAuthToken,
} from "../utils/auth";

const API_BASE_URL = "http://localhost:5000/api";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getAuthToken());
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(getAuthToken()));

  const fetchUserProfile = useCallback(async (activeToken) => {
    if (!activeToken) {
      return null;
    }

    try {
      const response = await fetch(`${API_BASE_URL}/auth/me`, {
        headers: {
          Authorization: `Bearer ${activeToken}`,
        },
      });

      const data = await response.json();

      if (response.status === 401 || response.status === 403) {
        clearAuthToken();
        setToken(null);
        setUser(null);
        return null;
      }

      if (response.ok && data.user) {
        setUser(data.user);
        return data.user;
      }
    } catch {
      // Preserve token across transient network errors
    } finally {
      setLoading(false);
    }

    return null;
  }, []);

  // Restore session on initial mount and whenever token changes
  useEffect(() => {
    if (!token) return;

    let ignore = false;
    const restoreSession = async () => {
      const profile = await fetchUserProfile(token);
      if (ignore && profile) {
        return;
      }
    };

    restoreSession();
    return () => {
      ignore = true;
    };
  }, [token, fetchUserProfile]);

  // Sync auth state across tabs or external token updates
  useEffect(() => {
    const syncToken = () => {
      const storedToken = getAuthToken();
      setToken((prev) => (prev === storedToken ? prev : storedToken));
      if (!storedToken) {
        setUser(null);
        setLoading(false);
      } else {
        setLoading(true);
      }
    };

    window.addEventListener("storage", syncToken);
    window.addEventListener(AUTH_CHANGE_EVENT, syncToken);

    return () => {
      window.removeEventListener("storage", syncToken);
      window.removeEventListener(AUTH_CHANGE_EVENT, syncToken);
    };
  }, []);

  const login = useCallback((newToken, userData = null) => {
    setAuthToken(newToken);
    setToken(newToken);
    if (userData) {
      setUser(userData);
      setLoading(false);
    } else {
      setLoading(true);
    }
  }, []);

  const logout = useCallback(() => {
    clearAuthToken();
    setToken(null);
    setUser(null);
    setLoading(false);
  }, []);

  const refreshUser = useCallback(() => {
    const currentToken = getAuthToken();
    if (!currentToken) return Promise.resolve(null);
    setLoading(true);
    return fetchUserProfile(currentToken);
  }, [fetchUserProfile]);

  const updateUser = useCallback((updatedUser) => {
    setUser((prev) => {
      if (!updatedUser) return prev;
      return typeof updatedUser === "function" ? updatedUser(prev) : updatedUser;
    });
  }, []);

  const effectiveUser = token ? user : null;
  const effectiveLoading = Boolean(token) && loading;

  return (
    <AuthContext.Provider
      value={{
        token,
        user: effectiveUser,
        isAuthenticated: Boolean(token),
        loading: effectiveLoading,
        login,
        logout,
        refreshUser,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
