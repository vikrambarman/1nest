"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
).replace(/\/+$/, "");
const SESSION_COOKIE = "onenest_session";

type OtpChannel = "EMAIL" | "WHATSAPP" | "SMS";
type AuthStep = "credentials" | "otp" | "forgot" | "reset";

type LoginUser = {
  name?: string;
  email?: string;
  role?: string;
};

type ApiEnvelope = {
  success?: boolean;
  ok?: boolean;
  data?: {
    token?: string;
    accessToken?: string;
    otpRequired?: boolean;
    maskedTarget?: string;
    channel?: OtpChannel;
    user?: LoginUser;
  };
  error?: { message?: string };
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

async function postJson(path: string, payload: unknown): Promise<ApiEnvelope> {
  const res = await fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify(payload),
  });
  const raw = await res.text();
  let json: ApiEnvelope = {};
  if (raw) {
    try {
      json = JSON.parse(raw) as ApiEnvelope;
    } catch {
      throw new Error(`Unexpected response from API (HTTP ${res.status})`);
    }
  }
  const okFlag = res.ok && (json.success ?? json.ok ?? true);
  if (!okFlag) {
    throw new Error(
      json.error?.message || json.message || `Request failed (HTTP ${res.status})`
    );
  }
  return json;
}

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [step, setStep] = useState<AuthStep>("credentials");
  const [channel, setChannel] = useState<OtpChannel>("EMAIL");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [maskedTarget, setMaskedTarget] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function handleCredentialsSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const json = await postJson("/api/v1/auth/admin/login", {
        email: email.trim(),
        password,
        channel,
      });
      const data = json.data ?? {};
      setMaskedTarget(data.maskedTarget || email.trim());
      setOtp("");
      setCooldown(60);
      setStep("otp");
      setNotice(`OTP sent via ${data.channel || channel}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const json = await postJson("/api/v1/auth/admin/verify-otp", {
        email: email.trim(),
        otp: otp.trim(),
        channel,
      });
      const payload = json.data ?? {};
      const token = payload.token || payload.accessToken;
      const role = payload.user?.role?.toUpperCase();
      if (!token || role !== "ADMIN") {
        throw new Error("Admin privileges required");
      }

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

      const target =
        nextPath.startsWith("/") && !nextPath.startsWith("/login")
          ? nextPath
          : "/";
      router.replace(target);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP verification failed");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendOtp() {
    if (cooldown > 0 || loading) return;
    setError("");
    setLoading(true);
    try {
      await postJson("/api/v1/auth/admin/resend-otp", {
        email: email.trim(),
        channel,
      });
      setCooldown(60);
      setNotice("New OTP sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend OTP");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);
    try {
      const json = await postJson("/api/v1/auth/admin/forgot-password", {
        email: email.trim(),
        channel,
      });
      setMaskedTarget(json.data?.maskedTarget || email.trim());
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setCooldown(60);
      setStep("reset");
      setNotice("Reset OTP sent.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send reset OTP");
    } finally {
      setLoading(false);
    }
  }

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    if (newPassword !== confirmPassword) {
      setError("New password and confirm password do not match");
      return;
    }

    setLoading(true);
    try {
      await postJson("/api/v1/auth/admin/reset-password", {
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      });
      setPassword("");
      setOtp("");
      setNewPassword("");
      setConfirmPassword("");
      setStep("credentials");
      setNotice("Password updated. Please sign in with your new password.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Password reset failed");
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
            1nest Admin Auth
          </h1>
        </div>

        <div className="mt-4">
          <label className="mb-1 block text-xs font-medium text-gray-700">
            OTP Delivery Channel
          </label>
          <select
            value={channel}
            onChange={(e) => setChannel(e.target.value as OtpChannel)}
            className="w-full rounded-xl border border-gray-300 px-3 py-2 text-xs text-gray-900"
          >
            <option value="EMAIL">Email (Resend)</option>
            <option value="WHATSAPP">WhatsApp (Fast2SMS)</option>
            <option value="SMS">SMS DLT (Future Ready)</option>
          </select>
        </div>

        {notice ? (
          <p className="mt-3 rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
            {notice}
          </p>
        ) : null}

        {error ? (
          <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}

        {step === "credentials" && (
          <form onSubmit={handleCredentialsSubmit} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm text-gray-900"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 pr-16 text-sm text-gray-900"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-600 hover:text-gray-900"
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {loading ? "Sending OTP..." : "Continue with OTP"}
            </button>

            <button
              type="button"
              onClick={() => {
                setError("");
                setNotice("");
                setStep("forgot");
              }}
              className="w-full text-center text-xs font-medium text-gray-600 hover:text-gray-900"
            >
              Forgot password?
            </button>
          </form>
        )}

        {step === "otp" && (
          <form onSubmit={handleVerifyOtp} className="mt-4 space-y-4">
            <p className="text-xs text-gray-600">
              Enter 6-digit OTP sent to <strong>{maskedTarget}</strong>
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit OTP"
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-center text-base tracking-widest text-gray-900"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify & Sign In"}
            </button>
            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => setStep("credentials")}
                className="text-gray-600 hover:text-gray-900"
              >
                Back
              </button>
              <button
                type="button"
                disabled={cooldown > 0 || loading}
                onClick={handleResendOtp}
                className="font-medium text-gray-900 disabled:opacity-40"
              >
                {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
              </button>
            </div>
          </form>
        )}

        {step === "forgot" && (
          <form onSubmit={handleForgotSubmit} className="mt-4 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Admin Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm text-gray-900"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {loading ? "Sending Reset OTP..." : "Send Reset OTP"}
            </button>
            <button
              type="button"
              onClick={() => setStep("credentials")}
              className="w-full text-center text-xs text-gray-600 hover:text-gray-900"
            >
              Back to login
            </button>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleResetSubmit} className="mt-4 space-y-4">
            <p className="text-xs text-gray-600">
              OTP sent to <strong>{maskedTarget}</strong>
            </p>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="6-digit OTP"
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm text-gray-900"
            />

            <div className="relative">
              <input
                type={showNewPassword ? "text" : "password"}
                minLength={8}
                required
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 chars)"
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 pr-16 text-sm text-gray-900"
              />
              <button
                type="button"
                onClick={() => setShowNewPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-600 hover:text-gray-900"
              >
                {showNewPassword ? "Hide" : "Show"}
              </button>
            </div>

            <div className="relative">
              <input
                type={showConfirmPassword ? "text" : "password"}
                minLength={8}
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 pr-16 text-sm text-gray-900"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-600 hover:text-gray-900"
              >
                {showConfirmPassword ? "Hide" : "Show"}
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {loading ? "Updating..." : "Reset Password"}
            </button>
          </form>
        )}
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
