/** Base API : chaîne vide = URLs relatives (proxy Vite → Django). */
export const getApiBase = () => import.meta.env.VITE_API_BASE_URL ?? "";

export const AUTH_ACCESS_KEY = "elixir_jwt_access";
export const AUTH_REFRESH_KEY = "elixir_jwt_refresh";

export function getStoredAccessToken(): string | null {
  return localStorage.getItem(AUTH_ACCESS_KEY);
}

export function setStoredTokens(access: string, refresh: string) {
  localStorage.setItem(AUTH_ACCESS_KEY, access);
  localStorage.setItem(AUTH_REFRESH_KEY, refresh);
}

export function clearStoredTokens() {
  localStorage.removeItem(AUTH_ACCESS_KEY);
  localStorage.removeItem(AUTH_REFRESH_KEY);
}

export function authHeaders(access: string | null): HeadersInit {
  if (!access) return {};
  return { Authorization: `Bearer ${access}` };
}
