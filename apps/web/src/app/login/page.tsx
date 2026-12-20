"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

type Step = "phone" | "otp";
type Channel = "WHATSAPP" | "EMAIL";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next");
  const safeRedirect =
    nextPath && nextPath.startsWith("/") ? nextPath : "/dashboard";

  const [step, setStep] = useState<Step>("phone");
  const [channel, setChannel] = useState<Channel>("WHATSAPP");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  async function handleSendOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${apiUrl}/api/v1/auth/otp/send`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone,
          channel,
          email: channel === "EMAIL" ? email.trim() : undefined,
        }),
      });

      const json = await response.json();

      if (!json.success) {
        throw new Error(json.error?.message ?? "Unable to send OTP");
      }

      setStep("otp");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send OTP");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");

    try {
      const response = await fetch(`${apiUrl}/api/v1/auth/otp/verify`, {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          phone,
          code: otp,
          name: name || undefined,
        }),
      });

      const json = await response.json();

      if (!json.success) {
        throw new Error(json.error?.message ?? "Unable to verify OTP");
      }

      router.push(safeRedirect);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to verify OTP");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="flex items-center justify-between">
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
            1nest Account
          </span>
          <Link
            href="/services"
            className="text-xs font-medium text-gray-500 hover:text-indigo-600"
          >
            Browse Services →
          </Link>
        </div>

        <h1 className="mt-4 text-2xl font-bold text-gray-900">Login</h1>
        <p className="mt-1 text-sm text-gray-600">
          Sign in to view requests, estimates, and payments.
        </p>

        {step === "phone" ? (
          <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-800">
                OTP Channel
              </label>
              <select
                value={channel}
                onChange={(event) => setChannel(event.target.value as Channel)}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-sm text-gray-900 focus:border-indigo-500 focus:outline-none"
              >
                <option value="WHATSAPP">WhatsApp</option>
                <option value="EMAIL">Email</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-800">
                Mobile Number
              </label>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                inputMode="numeric"
                required
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-900 focus:border-indigo-500 focus:outline-none"
                placeholder="9876543210"
              />
            </div>

            {channel === "EMAIL" ? (
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-800">
                  Email Address
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-900 focus:border-indigo-500 focus:outline-none"
                  placeholder="you@example.com"
                />
              </div>
            ) : null}

            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? "Sending..." : "Send OTP"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-800">
                OTP
              </label>
              <input
                value={otp}
                onChange={(event) => setOtp(event.target.value)}
                required
                minLength={6}
                maxLength={6}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-900 focus:border-indigo-500 focus:outline-none"
                placeholder="123456"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-800">
                Your Name
              </label>
              <input
                value={name}
                onChange={(event) => setName(event.target.value)}
                minLength={2}
                maxLength={120}
                className="w-full rounded-xl border border-gray-300 px-4 py-3 text-gray-900 focus:border-indigo-500 focus:outline-none"
                placeholder="Enter your name"
              />
            </div>

            {error ? (
              <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </div>
            ) : null}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

            <button
              type="button"
              onClick={() => setStep("phone")}
              className="w-full text-center text-sm text-gray-600 hover:underline"
            >
              Change mobile number
            </button>
          </form>
        )}
      </div>
    </main>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <main className="mx-auto flex min-h-[75vh] max-w-md items-center px-4 py-12">
          <div className="w-full rounded-3xl border border-gray-200 bg-white p-8 text-sm text-gray-500 shadow-sm">
            Loading login...
          </div>
        </main>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}
