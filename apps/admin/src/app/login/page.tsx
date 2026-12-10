"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");
const SESSION_COOKIE = "onenest_session";

type LoginUser = {
  name?: string;
  email?: string;
  role?: string;
};

type LoginResponse = {
  success?: boolean;
  ok?: boolean;
  data?: {
    token?: string;
    accessToken?: string;
    user?: LoginUser;
  };
  token?: string;
  accessToken?: string;
  user?: LoginUser;
  error?: {
    message?: string;
  };
  message?: string;
};

function setAdminSessionCookie(token: string) {
  if (typeof document === "undefined") return;
  const maxAge = 7 * 24 * 60 * 60;
  const secureFlag =
    typeof window !== "undefined" && window.location.protocol === "https:"
      ? "; Secure"
      : "";
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(
    token
  )}; Path=/; Max-Age=${maxAge}; SameSite=Lax${secureFlag}`;
}

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/auth/admin/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email: email.trim(), password }),
      });

      const rawText = await res.text();
      let json: LoginResponse = {};

      if (rawText) {
        try {
          json = JSON.parse(rawText) as LoginResponse;
        } catch {
          throw new Error(
            `Unexpected response from API (HTTP ${res.status})`
          );
        }
      }

      const isSuccess = res.ok && (json.success ?? json.ok ?? true);
      if (!isSuccess) {
        throw new Error(
          json.error?.message ||
            json.message ||
            `Admin login failed (HTTP ${res.status})`
        );
      }

      const payload = json.data ?? json;
      const token = payload.token || payload.accessToken;
      const role = payload.user?.role?.toUpperCase();

      if (!token || role !== "ADMIN") {
        throw new Error("Admin privileges required");
      }

      if (typeof window !== "undefined") {
        window.localStorage.setItem("admin_token", token);
        window.localStorage.setItem(
          "admin_user",
          JSON.stringify({
            name: payload.user?.name?.trim() || "Vikram Barman",
            role: "ADMIN",
            city: "Ambikapur, IN",
            email: payload.user?.email?.trim() || email.trim(),
          })
        );
        setAdminSessionCookie(token);
      }

      const target =
        nextPath.startsWith("/") && !nextPath.startsWith("/login")
          ? nextPath
          : "/";
      router.replace(target);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gray-900 text-xs font-bold text-white">
            1N
          </span>
          <h1 className="text-lg font-semibold text-gray-900">
            1nest Admin Login
          </h1>
        </div>
        <p className="mt-1 text-xs text-gray-500">
          Sign in with your administrator email and password
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Admin Email
            </label>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm text-gray-900"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Password
            </label>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm text-gray-900"
            />
          </div>

          {error ? (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {loading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50" />}>
      <AdminLoginForm />
    </Suspense>
  );
}