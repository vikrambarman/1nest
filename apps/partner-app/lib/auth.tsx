import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import * as SecureStore from "expo-secure-store";
import { apiRequest } from "@/lib/api";

const TOKEN_KEY = "onenest_partner_token";
const USER_KEY = "onenest_partner_user";

export type PartnerAuthUser = {
  id: string;
  phone: string;
  name: string | null;
  role: string;
};

type AuthContextValue = {
  user: PartnerAuthUser | null;
  token: string | null;
  loading: boolean;
  sendOtp: (phone: string) => Promise<{ devCode?: string }>;
  verifyOtp: (phone: string, code: string, name?: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<PartnerAuthUser | null>(null);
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
        // ignore
      } finally {
        setLoading(false);
      }
    }

    restoreSession();
  }, []);

  async function sendOtp(phone: string) {
    return apiRequest<{ devCode?: string }>("/api/v1/auth/otp/send", {
      method: "POST",
      body: { phone },
    });
  }

  async function verifyOtp(phone: string, code: string, name?: string) {
    const data = await apiRequest<{
      token: string;
      user: PartnerAuthUser;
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
      // ignore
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