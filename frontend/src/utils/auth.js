export const AUTH_CHANGE_EVENT = "ww-auth-change";

export function getAuthToken() {
  return localStorage.getItem("token");
}

export function isAuthenticated() {
  return Boolean(getAuthToken());
}

export function setAuthToken(token) {
  localStorage.setItem("token", token);
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}

export function clearAuthToken() {
  localStorage.removeItem("token");
  window.dispatchEvent(new Event(AUTH_CHANGE_EVENT));
}
