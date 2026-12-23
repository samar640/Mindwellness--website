import {
  createContext, useContext, useEffect,
  useMemo, useState, useCallback, useRef,
  type ReactNode,
} from "react";

interface User {
  id:    string;
  email: string;
}

interface LoginOptions {
  rememberMe?: boolean;
}

interface AuthContextValue {
  user:           User | null;
  isLoading:      boolean;
  lastLoginEmail: string;
  login:          (email: string, password: string, options?: LoginOptions) => Promise<User>;
  register:       (email: string, password: string) => Promise<User>;
  logout:         () => Promise<void>;
  checkAuth:      () => Promise<void>;
  forgotPassword: (email: string) => Promise<void>;
}

// FIX 1: Removed hardcoded 'http://localhost:5002'
// Relative URL works with Vite proxy in dev AND production — no changes ever needed
// This also stops the 404 on /api/alerts — everything now uses the same origin
const authUrl = (path: string) => `/api/auth/${path}`;

const AUTH_USER_KEY          = "mw_auth_user";
const LAST_EMAIL_STORAGE_KEY = "mw_last_login_email";

const AuthContext = createContext<AuthContextValue | null>(null);

// safeFetch kept exactly as it was — it is solid
async function safeFetch(url: string, init?: RequestInit) {
  try {
    const res = await fetch(url, {
      credentials: "include", // sends mw.sid session cookie
      ...init,
    });

    let data: any = null;
    const contentType = res.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      data = await res.json().catch(() => null);
    }

    if (!res.ok) {
      const message = data?.error || data?.message || "An error occurred.";
      return { ok: false, data: null, message };
    }
    return { ok: true, data, message: "" };
  } catch {
    return {
      ok: false,
      data: null,
      message: "Connection problem. Is the backend running?",
    };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user,           setUser]           = useState<User | null>(null);
  const [isLoading,      setIsLoading]      = useState(true);
  const [lastLoginEmail, setLastLoginEmail] = useState("");
  const userRef = useRef<User | null>(null);
  const lastFocusCheckAt = useRef(0);

  const persistLastEmail = useCallback((email: string) => {
    const cleaned = email.trim().toLowerCase();
    if (!cleaned) return;
    setLastLoginEmail(cleaned);
    localStorage.setItem(LAST_EMAIL_STORAGE_KEY, cleaned);
  }, []);

  // FIX 2: Read localStorage FIRST before network call
  // Without this, user = null for ~400ms on every refresh
  // Navbar sees !user during that window → skips fetchAlerts → bell stays empty
  const checkAuth = useCallback(async () => {
    try {
      const cached = localStorage.getItem(AUTH_USER_KEY);
      if (cached) {
        const parsed = JSON.parse(cached);
        if (parsed?.id) setUser(parsed as User);
      }
    } catch {}

    setIsLoading(true);

    const result = await safeFetch(authUrl("me"));
    const verifiedUser = result.ok ? result.data?.user as User | null : null;
    if (verifiedUser) {
      userRef.current = verifiedUser;
      setUser(verifiedUser);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(verifiedUser));
    } else {
      // Session expired — clear everything
      userRef.current = null;
      setUser(null);
      localStorage.removeItem(AUTH_USER_KEY);
    }

    setIsLoading(false);
  }, []);

  useEffect(() => {
    const rawLastEmail = localStorage.getItem(LAST_EMAIL_STORAGE_KEY);
    if (rawLastEmail) setLastLoginEmail(rawLastEmail);
    void checkAuth();
  }, [checkAuth]);

  // Re-verify session silently when user returns to tab
  useEffect(() => {
    const onFocus = () => {
      if (!userRef.current) return;
      const now = Date.now();
      if (now - lastFocusCheckAt.current < 30_000) return;
      lastFocusCheckAt.current = now;
      void checkAuth();
    };
    window.addEventListener("focus", onFocus);
    return () => window.removeEventListener("focus", onFocus);
  }, [checkAuth]);

  // FIX 3: useCallback on all functions — useMemo deps now correct and stable
  const login = useCallback(async (
    email:    string,
    password: string,
    options?: LoginOptions,
  ): Promise<User> => {
    const result = await safeFetch(authUrl("login"), {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({
        email,
        password,
        rememberMe: Boolean(options?.rememberMe),
      }),
    });
    if (!result.ok) throw new Error(result.message);
    const nextUser = result.data as User;
    userRef.current = nextUser;
    setUser(nextUser);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    persistLastEmail(email);
    return nextUser;
  }, [persistLastEmail]);

  const register = useCallback(async (
    email:    string,
    password: string,
  ): Promise<User> => {
    const result = await safeFetch(authUrl("register"), {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ email, password }),
    });
    if (!result.ok) throw new Error(result.message);
    const nextUser = result.data as User;
    userRef.current = nextUser;
    setUser(nextUser);
    localStorage.setItem(AUTH_USER_KEY, JSON.stringify(nextUser));
    persistLastEmail(email);
    return nextUser;
  }, [persistLastEmail]);

  const forgotPassword = useCallback(async (email: string): Promise<void> => {
    const result = await safeFetch(authUrl("forgot-password"), {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify({ email }),
    });
    if (!result.ok) throw new Error(result.message);
  }, []);

  // FIX 4: logout now clears localStorage
  // Before: logout cleared session but localStorage still had user data
  // Next checkAuth would read stale cache and think user was still logged in
  const logout = useCallback(async (): Promise<void> => {
    await safeFetch(authUrl("logout"), { method: "POST" });
    userRef.current = null;
    localStorage.removeItem(AUTH_USER_KEY);
    localStorage.removeItem(LAST_EMAIL_STORAGE_KEY);
    setUser(null);
  }, []);

  // All deps now stable via useCallback — no stale closure warnings
  const value = useMemo(() => ({
    user,
    isLoading,
    lastLoginEmail,
    login,
    register,
    logout,
    checkAuth,
    forgotPassword,
  }), [user, isLoading, lastLoginEmail, login, register, logout, checkAuth, forgotPassword]);

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}