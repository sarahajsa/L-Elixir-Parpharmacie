import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { clearStoredTokens, getApiBase, getStoredAccessToken, setStoredTokens, authHeaders } from "@/lib/authApi";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  first_name: string;
  last_name: string;
  phone_number?: string | null;
  is_staff?: boolean;
}

type AuthContextValue = {
  user: AuthUser | null;
  ready: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (payload: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
  }) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const parseError = async (r: Response): Promise<string> => {
  try {
    const j = await r.json();
    if (typeof j.detail === "string") return j.detail;
    if (Array.isArray(j.non_field_errors)) return j.non_field_errors[0] ?? "Erreur serveur";
    const first = Object.entries(j).find(([, v]) => Array.isArray(v) && v.length);
    if (first) return String((first[1] as string[])[0]);
  } catch {
    /* ignore */
  }
  return r.status >= 500 ? "Erreur serveur (vérifiez que Django tourne sur le port 8000)." : "Requête invalide";
};

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);
  const base = getApiBase();

  const fetchMe = useCallback(async (access: string) => {
    const r = await fetch(`${base}/api/accounts/me/`, { headers: { ...authHeaders(access) } });
    if (!r.ok) throw new Error("session");
    return (await r.json()) as AuthUser;
  }, [base]);

  const refreshUser = useCallback(async () => {
    const access = getStoredAccessToken();
    if (!access) {
      setUser(null);
      return;
    }
    try {
      const me = await fetchMe(access);
      setUser(me);
    } catch {
      clearStoredTokens();
      setUser(null);
    }
  }, [fetchMe]);

  useEffect(() => {
    void (async () => {
      await refreshUser();
      setReady(true);
    })();
  }, [refreshUser]);

  const login = useCallback(
    async (email: string, password: string) => {
      const r = await fetch(`${base}/api/accounts/login/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: email.trim(), password }),
      });
      if (!r.ok) throw new Error(await parseError(r));
      const tokens = (await r.json()) as { access: string; refresh: string };
      setStoredTokens(tokens.access, tokens.refresh);
      const me = await fetchMe(tokens.access);
      setUser(me);
      return me;
    },
    [base, fetchMe]
  );

  const register = useCallback(
    async (payload: { email: string; password: string; first_name: string; last_name: string }) => {
      const email = payload.email.trim();
      const r = await fetch(`${base}/api/accounts/register/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: email,
          email,
          password: payload.password,
          first_name: payload.first_name.trim(),
          last_name: payload.last_name.trim(),
        }),
      });
      if (!r.ok) throw new Error(await parseError(r));
      await login(email, payload.password);
    },
    [base, login]
  );

  const logout = useCallback(() => {
    clearStoredTokens();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        ready,
        isAuthenticated: !!user,
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth doit être utilisé dans AuthProvider");
  return ctx;
};
