import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import * as SecureStore from "expo-secure-store";
import { apiRequest } from "./api";

const TOKEN_KEY = "onenest_token";
const USER_KEY = "onenest_user";

export type MobileAuthUser = {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: string;
};

type AuthContextValue = {
  user: MobileAuthUser | null;
  token: string | null;
  loading: boolean;
  sendOtp: (phone: string) => Promise<{ devCode?: string }>;
  verifyOtp: (phone: string, code: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<MobileAuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function restoreSession() {
      try {
        const storedToken = await SecureStore.getItemAsync(TOKEN_KEY);
        const storedUser = await SecureStore.getItemAsync(USER_KEY);

        if (storedToken && storedUser) {
          setToken(storedToken);
          setUser(JSON.parse(storedUser));
        }
      } catch {
        // Ignore restore errors
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, []);

  async function sendOtp(phone: string) {
    const data = await apiRequest<{
      maskedPhone: string;
      devCode?: string;
    }>("/api/v1/auth/otp/send", {
      method: "POST",
      body: { phone },
    });

    return data;
  }

  async function verifyOtp(phone: string, code: string, name?: string) {
    const data = await apiRequest<{
      token: string;
      user: MobileAuthUser;
    }>("/api/v1/auth/otp/verify", {
      method: "POST",
      body: {
        phone,
        code,
        name,
      },
    });

    await SecureStore.setItemAsync(TOKEN_KEY, data.token);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(data.user));

    setToken(data.token);
    setUser(data.user);
  }

  async function logout() {
    try {
      if (token) {
        await apiRequest("/api/v1/auth/logout", {
          method: "POST",
          token,
        });
      }
    } catch {
      // Ignore logout API errors
    }

    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);

    setToken(null);
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        sendOtp,
        verifyOtp,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}