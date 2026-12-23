import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useMemo,
  type ReactNode,
} from 'react';

const AUTH_USER_KEY = "mw_auth_user";
const API_BASE_URL = "http://localhost:5002";

interface User {
  id: string;
  email: string;
}

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  isLoading: true,
  isAuthenticated: false,
  login: async (_email: string, _password: string) => Promise.resolve(),
  register: async (_email: string, _password: string) => Promise.resolve(),
  logout: async () => Promise.resolve(),
});

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchUser = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/me`, {
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      });

      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data && typeof data === 'object' && 'id' in data) {
          setUser(data as User);
          localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data));
        } else {
          setUser(null);
          localStorage.removeItem(AUTH_USER_KEY);
        }
      } else {
        setUser(null);
        localStorage.removeItem(AUTH_USER_KEY);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUser();
  }, [fetchUser]);

  const login = useCallback(async (email: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || "Login failed. Please check your credentials.");
    }

    const data = await res.json().catch(() => null);
    if (data && typeof data === 'object' && 'id' in data) {
      setUser(data as User);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data));
    } else {
      throw new Error("Invalid response format from server.");
    }
  }, []);

  const register = useCallback(async (email: string, password: string) => {
    const res = await fetch(`${API_BASE_URL}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
      credentials: "include",
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({}));
      throw new Error(errorData.error || "Registration failed.");
    }

    const data = await res.json().catch(() => null);
    if (data && typeof data === 'object' && 'id' in data) {
      setUser(data as User);
      localStorage.setItem(AUTH_USER_KEY, JSON.stringify(data));
    } else {
      throw new Error("Invalid response format from server.");
    }
  }, []);

  const logout = useCallback(async () => {
    try {
      await fetch(`${API_BASE_URL}/api/auth/logout`, {
        method: "POST",
        credentials: "include",
      });
    } catch (err) {
      console.error("Logout error:", err);
    } finally {
      localStorage.removeItem(AUTH_USER_KEY);
      setUser(null);
    }
  }, []);

  const contextValue = useMemo(() => ({
    user,
    isLoading,
    isAuthenticated: !!user,
    login,
    register,
    logout,
  }), [user, isLoading, login, register, logout]);

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  return useContext(AuthContext);
}
