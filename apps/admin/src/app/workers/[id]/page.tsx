"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { adminOpsRequest } from "@/lib/ops-api";
import { classifyPaymentStatus, summarizePayments } from "@/lib/payment-summary";

type WorkerJobRow = {
    id: string;
    jobNumber?: string | null;
    status: string;
    scheduledAt?: string | null;
    completedAt?: string | null;
    createdAt: string;
    request?: {
        id?: string;
        reference?: string;
        service?: { name?: string | null } | null;
    } | null;
};

type WorkerPaymentRow = {
    id: string;
    paymentNumber?: string | null;
    purpose?: string | null;
    amount: string | number;
    method?: string | null;
    status?: string | null;
    paidAt?: string | null;
    createdAt: string;
};

type WorkerSettlementRow = {
    id: string;
    date: string;
    totalCash: string | number;
    totalUpi: string | number;
    totalCollected: string | number;
    status: string;
    note?: string | null;
    createdAt: string;
};

type WorkerDetail = {
    id: string;
    name: string | null;
    phone: string;
    email: string | null;
    role: string;
    status: string;
    createdAt: string;
    jobs?: WorkerJobRow[];
    collectedPayments?: WorkerPaymentRow[];
    settlements?: WorkerSettlementRow[];
};

function getJobBadgeClass(status?: string) {
    const s = (status ?? "").toUpperCase();
    if (s === "COMPLETED") {
        return "border-emerald-200 bg-emerald-50 text-emerald-700";
    }
    if (s === "CANCELLED") {
        return "border-red-200 bg-red-50 text-red-700";
    }
    if (s === "IN_PROGRESS" || s === "EN_ROUTE" || s === "ARRIVED") {
        return "border-indigo-200 bg-indigo-50 text-indigo-700";
    }
    return "border-amber-200 bg-amber-50 text-amber-800";
}

function getPaymentBadge(rawStatus?: string | null) {
    const bucket = classifyPaymentStatus(rawStatus);
    const label = (rawStatus ?? "INITIATED").toUpperCase();

    if (bucket === "PAID") {
        return {
            label,
            className: "border-emerald-200 bg-emerald-50 text-emerald-700",
        };
    }
    if (bucket === "REFUNDED") {
        return {
            label,
            className: "border-purple-200 bg-purple-50 text-purple-700",
        };
    }
    if (bucket === "FAILED") {
        return {
            label,
            className: "border-red-200 bg-red-50 text-red-700",
        };
    }
    return {
        label,
        className: "border-amber-200 bg-amber-50 text-amber-800",
    };
}

export default function AdminWorkerDetailPage() {
    const params = useParams<{ id: string }>();
    const router = useRouter();
    const id = params?.id ?? "";

    const [worker, setWorker] = useState<WorkerDetail | null>(null);
    const [name, setName] = useState("");
    const [phone, setPhone] = useState("");
    const [email, setEmail] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadDetail = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        setError("");
        try {
            const data = await adminOpsRequest<WorkerDetail>(
                `/api/v1/admin/workers/${encodeURIComponent(id)}`
            );
            setWorker(data);
            setName(data.name ?? "");
            setPhone(data.phone ?? "");
            setEmail(data.email ?? "");
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to load worker details"
            );
        } finally {
            setLoading(false);
        }
    }, [id]);

    useEffect(() => {
        loadDetail();
    }, [loadDetail]);

    async function handleSave(e: React.FormEvent) {
        e.preventDefault();
        setSaving(true);
        setError("");
        setMessage("");
        try {
            await adminOpsRequest(`/api/v1/admin/workers/${encodeURIComponent(id)}`, {
                method: "PATCH",
                body: {
                    name: name.trim() || undefined,
                    phone: phone.trim() || undefined,
                    email: email.trim() || undefined,
                },
            });
            setMessage("Worker profile updated.");
            await loadDetail();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to update worker");
        } finally {
            setSaving(false);
        }
    }

    async function handleDelete() {
        setSaving(true);
        setError("");
        try {
            await adminOpsRequest(`/api/v1/admin/workers/${encodeURIComponent(id)}`, {
                method: "DELETE",
            });
            router.push("/workers");
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Unable to delete worker");
            setSaving(false);
        }
    }

    const jobs = Array.isArray(worker?.jobs) ? worker.jobs : [];
    const payments = Array.isArray(worker?.collectedPayments)
        ? worker.collectedPayments
        : [];
    const settlements = Array.isArray(worker?.settlements)
        ? worker.settlements
        : [];

    const jobStats = useMemo(() => {
        const completed = jobs.filter(
            (j) => (j.status ?? "").toUpperCase() === "COMPLETED"
        ).length;
        const active = jobs.filter((j) => {
            const s = (j.status ?? "").toUpperCase();
            return s !== "COMPLETED" && s !== "CANCELLED";
        }).length;
        return { total: jobs.length, completed, active };
    }, [jobs]);

    const paymentSummary = useMemo(() => summarizePayments(payments), [payments]);

    const settledTotal = useMemo(
        () =>
            settlements.reduce(
                (sum, item) => sum + Number(item.totalCollected || 0),
                0
            ),
        [settlements]
    );

    const displayTitle = worker
        ? worker.name?.trim() || worker.phone || "Worker"
        : "Worker Detail";

    const shortRef = worker?.id
        ? `WRK-${worker.id.slice(-6).toUpperCase()}`
        : "";

    const initials = (worker?.name?.trim() || worker?.phone || "W")
        .slice(0, 2)
        .toUpperCase();

    return (
        <main className="p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5">
                <div className="flex items-center gap-4">
                    <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gray-900 text-sm font-semibold text-white">
                        {initials}
                    </div>
                    <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                            <h1 className="text-xl font-semibold text-gray-900">
                                {displayTitle}
                            </h1>
                            {shortRef ? (
                                <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-0.5 font-mono text-xs text-gray-600">
                                    {shortRef}
                                </span>
                            ) : null}
                            {worker?.status ? (
                                <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
                                    {worker.status}
                                </span>
                            ) : null}
                        </div>
                        {worker ? (
                            <p className="mt-1 text-xs text-gray-500">
                                {worker.phone}
                                {worker.email ? ` · ${worker.email}` : ""} · Joined{" "}
                                {new Date(worker.createdAt).toLocaleDateString()}
                            </p>
                        ) : null}
                    </div>
                </div>

                <Link
                    href="/workers"
                    className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                    ← Back to Workers
                </Link>
            </div>

            {loading ? (
                <p className="text-sm text-gray-600">Loading worker details...</p>
            ) : error && !worker ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            ) : !worker ? null : (
                <>
                    {/* KPI Cards */}
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="rounded-2xl border border-gray-200 bg-white p-4">
                            <p className="text-xs font-medium text-gray-500">Total Jobs</p>
                            <p className="mt-1.5 text-2xl font-semibold text-gray-900">
                                {jobStats.total}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                                {jobStats.completed} completed · {jobStats.active} active
                            </p>
                        </div>

                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                            <p className="text-xs font-medium text-emerald-800">
                                Confirmed Collected
                            </p>
                            <p className="mt-1.5 text-2xl font-semibold text-emerald-900">
                                ₹{paymentSummary.paidAmount.toFixed(2)}
                            </p>
                            <p className="mt-1 text-xs text-emerald-700">
                                {paymentSummary.paidCount} confirmed payment
                                {paymentSummary.paidCount === 1 ? "" : "s"}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
                            <p className="text-xs font-medium text-amber-800">
                                Pending / Unconfirmed
                            </p>
                            <p className="mt-1.5 text-2xl font-semibold text-amber-900">
                                ₹{paymentSummary.initiatedAmount.toFixed(2)}
                            </p>
                            <p className="mt-1 text-xs text-amber-700">
                                {paymentSummary.initiatedCount} awaiting verification
                            </p>
                        </div>

                        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
                            <p className="text-xs font-medium text-indigo-800">
                                Settlements
                            </p>
                            <p className="mt-1.5 text-2xl font-semibold text-indigo-900">
                                ₹{settledTotal.toFixed(2)}
                            </p>
                            <p className="mt-1 text-xs text-indigo-700">
                                {settlements.length} settlement record
                                {settlements.length === 1 ? "" : "s"}
                            </p>
                        </div>
                    </section>

                    {/* Profile & Edit Form */}
                    <div className="grid gap-6 lg:grid-cols-2">
                        <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
                            <h2 className="text-base font-semibold text-gray-900">
                                Worker Profile Overview
                            </h2>
                            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                                <div className="rounded-xl bg-gray-50 p-3">
                                    <dt className="text-xs text-gray-500">Full Name</dt>
                                    <dd className="mt-0.5 font-medium text-gray-900">
                                        {worker.name || "Not provided"}
                                    </dd>
                                </div>
                                <div className="rounded-xl bg-gray-50 p-3">
                                    <dt className="text-xs text-gray-500">Mobile Number</dt>
                                    <dd className="mt-0.5 font-medium text-gray-900">
                                        {worker.phone || "-"}
                                    </dd>
                                </div>
                                <div className="rounded-xl bg-gray-50 p-3">
                                    <dt className="text-xs text-gray-500">Email Address</dt>
                                    <dd className="mt-0.5 font-medium text-gray-900">
                                        {worker.email || "Not provided"}
                                    </dd>
                                </div>
                                <div className="rounded-xl bg-gray-50 p-3">
                                    <dt className="text-xs text-gray-500">Role & Status</dt>
                                    <dd className="mt-0.5 font-medium text-gray-900">
                                        {worker.role} · {worker.status}
                                    </dd>
                                </div>
                            </dl>
                        </section>

                        <form
                            onSubmit={handleSave}
                            className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
                        >
                            <h2 className="text-base font-semibold text-gray-900">
                                Update Worker Details
                            </h2>

                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <label className="mb-1 block text-xs font-medium text-gray-700">
                                        Name
                                    </label>
                                    <input
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                        placeholder="Enter worker name"
                                        className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                                    />
                                </div>

                                <div>
                                    <label className="mb-1 block text-xs font-medium text-gray-700">
                                        Phone
                                    </label>
                                    <input
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        required
                                        className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-gray-700">
                                    Email
                                </label>
                                <input
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="Optional"
                                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                                />
                            </div>

                            {message ? (
                                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                                    {message}
                                </div>
                            ) : null}

                            {error ? (
                                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                                    {error}
                                </div>
                            ) : null}

                            <div className="flex items-center justify-between pt-1">
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                                >
                                    {saving ? "Saving..." : "Save Changes"}
                                </button>

                                <button
                                    type="button"
                                    disabled={saving}
                                    onClick={handleDelete}
                                    className="rounded-xl border border-red-300 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                    Delete Worker
                                </button>
                            </div>
                        </form>
                    </div>

                    {/* Assigned Jobs */}
                    <section className="rounded-2xl border border-gray-200 bg-white p-5">
                        <h2 className="text-base font-semibold text-gray-900">
                            Assigned Jobs ({jobs.length})
                        </h2>
                        {jobs.length === 0 ? (
                            <p className="mt-3 text-sm text-gray-600">
                                No jobs assigned to this worker yet.
                            </p>
                        ) : (
                            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                                {jobs.map((j) => (
                                    <Link
                                        key={j.id}
                                        href={`/jobs/${j.id}`}
                                        className="rounded-xl border border-gray-200 p-3.5 transition hover:border-gray-300 hover:bg-gray-50"
                                    >
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="font-mono text-xs font-semibold text-gray-900">
                                                {j.jobNumber || `JOB-${j.id.slice(-6).toUpperCase()}`}
                                            </span>
                                            <span
                                                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${getJobBadgeClass(
                                                    j.status
                                                )}`}
                                            >
                                                {j.status}
                                            </span>
                                        </div>
                                        <p className="mt-1.5 text-sm font-medium text-gray-800">
                                            {j.request?.service?.name ?? "Service Job"}
                                        </p>
                                        <p className="mt-1 text-xs text-gray-500">
                                            {j.request?.reference ? `${j.request.reference} · ` : ""}
                                            {new Date(j.createdAt).toLocaleDateString()}
                                        </p>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* Collected Payments & Settlements */}
                    <div className="grid gap-6 lg:grid-cols-2">
                        <section className="rounded-2xl border border-gray-200 bg-white p-5">
                            <h2 className="text-base font-semibold text-gray-900">
                                Collected Payments ({payments.length})
                            </h2>
                            {payments.length === 0 ? (
                                <p className="mt-3 text-sm text-gray-600">
                                    No collected payments recorded.
                                </p>
                            ) : (
                                <div className="mt-4 space-y-2.5 text-sm">
                                    {payments.map((p) => {
                                        const badge = getPaymentBadge(p.status);
                                        return (
                                            <div
                                                key={p.id}
                                                className="flex items-center justify-between rounded-xl border border-gray-100 p-3"
                                            >
                                                <div>
                                                    <p className="font-mono text-xs font-semibold text-gray-900">
                                                        {p.paymentNumber ||
                                                            `PAY-${p.id.slice(-6).toUpperCase()}`}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-gray-500">
                                                        {p.method ?? "-"} · {p.purpose ?? "Service"}
                                                    </p>
                                                </div>
                                                <div className="text-right">
                                                    <p className="font-semibold text-gray-900">
                                                        ₹{Number(p.amount || 0).toFixed(2)}
                                                    </p>
                                                    <span
                                                        className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                                                    >
                                                        {badge.label}
                                                    </span>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </section>

                        <section className="rounded-2xl border border-gray-200 bg-white p-5">
                            <h2 className="text-base font-semibold text-gray-900">
                                Settlements ({settlements.length})
                            </h2>
                            {settlements.length === 0 ? (
                                <p className="mt-3 text-sm text-gray-600">
                                    No settlements found for this worker.
                                </p>
                            ) : (
                                <div className="mt-4 space-y-2.5 text-sm">
                                    {settlements.map((s) => (
                                        <div
                                            key={s.id}
                                            className="flex items-center justify-between rounded-xl border border-gray-100 p-3"
                                        >
                                            <div>
                                                <p className="font-mono text-xs font-semibold text-gray-900">
                                                    SET-{s.id.slice(-6).toUpperCase()} ·{" "}
                                                    {new Date(s.date).toLocaleDateString()}
                                                </p>
                                                <p className="mt-0.5 text-xs text-gray-500">
                                                    Cash: ₹{Number(s.totalCash || 0).toFixed(2)} · UPI: ₹
                                                    {Number(s.totalUpi || 0).toFixed(2)}
                                                </p>
                                            </div>
                                            <div className="text-right">
                                                <p className="font-semibold text-gray-900">
                                                    ₹{Number(s.totalCollected || 0).toFixed(2)}
                                                </p>
                                                <span className="mt-1 inline-flex rounded-full border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                                                    {s.status}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    </div>
                </>
            )}
        </main>
    );
}