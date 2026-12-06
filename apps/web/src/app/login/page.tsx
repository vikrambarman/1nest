"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Step = "phone" | "otp";

export default function LoginPage() {
    const router = useRouter();

    const [step, setStep] = useState<Step>("phone");
    const [phone, setPhone] = useState("");
    const [otp, setOtp] = useState("");
    const [name, setName] = useState("");
    const [devCode, setDevCode] = useState("");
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
                body: JSON.stringify({ phone }),
            });

            const json = await response.json();

            if (!json.success) {
                throw new Error(json.error?.message ?? "Unable to send OTP");
            }

            setDevCode(json.data.devCode ?? "");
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

            router.push("/dashboard");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to verify OTP");
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="mx-auto flex min-h-[70vh] max-w-md items-center px-4">
            <div className="w-full rounded-3xl border border-gray-200 p-8 shadow-sm">
                <h1 className="text-2xl font-bold text-gray-900">Login</h1>

                {step === "phone" ? (
                    <form onSubmit={handleSendOtp} className="mt-6 space-y-4">
                        <div>
                            <label className="mb-1 block text-sm font-medium text-gray-800">
                                Mobile Number
                            </label>

                            <input
                                value={phone}
                                onChange={(event) => setPhone(event.target.value)}
                                inputMode="numeric"
                                required
                                className="w-full rounded-xl border border-gray-300 px-4 py-3"
                                placeholder="9876543210"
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
                            className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                        >
                            {loading ? "Sending..." : "Send OTP"}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
                        {devCode ? (
                            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                                Dev OTP: {devCode}
                            </div>
                        ) : null}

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
                                className="w-full rounded-xl border border-gray-300 px-4 py-3"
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
                                className="w-full rounded-xl border border-gray-300 px-4 py-3"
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
                            className="w-full rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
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