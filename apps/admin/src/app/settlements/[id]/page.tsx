"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { adminOpsRequest } from "@/lib/ops-api";
import { classifyPaymentStatus, summarizePayments } from "@/lib/payment-summary";

type DayPaymentRow = {
    id: string;
    paymentNumber: string;
    purpose: string;
    method: string;
    status: string;
    amount: string | number;
    paidAt?: string | null;
    createdAt: string;
    user?: { id: string; name: string | null; phone: string } | null;
    request?: {
        id: string;
        reference: string;
        customerName: string;
        customerPhone: string;
    } | null;
};

type SettlementDetail = {
    id: string;
    workerId: string;
    date: string;
    totalCash: string | number;
    totalUpi: string | number;
    totalCollected: string | number;
    status: string;
    note?: string | null;
    submittedAt?: string | null;
    approvedAt?: string | null;
    worker?: { id: string; name: string | null; phone: string } | null;
    payments?: DayPaymentRow[];
};

const EDITABLE_SETTLEMENT_STATUSES = [
    "DRAFT",
    "SUBMITTED",
    "APPROVED",
    "REJECTED",
] as const;

function getSettlementBadgeClass(status?: string) {
    const s = (status ?? "").toUpperCase();
    if (s === "APPROVED") {
        return "border-emerald-200 bg-emerald-50 text-emerald-700";
    }
    if (s === "REJECTED") {
        return "border-red-200 bg-red-50 text-red-700";
    }
    if (s === "SUBMITTED") {
        return "border-amber-200 bg-amber-50 text-amber-800";
    }
    return "border-gray-200 bg-gray-100 text-gray-700";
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

export default function AdminSettlementDetailPage() {
    const params = useParams<{ id: string }>();
    const id = params?.id ?? "";

    const [settlement, setSettlement] = useState<SettlementDetail | null>(null);
    const [status, setStatus] = useState("DRAFT");
    const [note, setNote] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const loadDetail = useCallback(async () => {
        if (!id) return;
        setLoading(true);
        setError("");
        try {
            const data = await adminOpsRequest<SettlementDetail>(
                `/api/v1/admin/settlements/${encodeURIComponent(id)}`
            );
            setSettlement(data);
            setStatus(data.status ?? "DRAFT");
            setNote(data.note ?? "");
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to load settlement details"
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
            await adminOpsRequest(
                `/api/v1/admin/settlements/${encodeURIComponent(id)}`,
                {
                    method: "PATCH",
                    body: {
                        status,
                        note: note.trim() || null,
                    },
                }
            );
            setMessage("Settlement updated.");
            await loadDetail();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unable to update settlement"
            );
        } finally {
            setSaving(false);
        }
    }

    const payments = Array.isArray(settlement?.payments) ? settlement.payments : [];
    const dayPaymentSummary = useMemo(
        () => summarizePayments(payments),
        [payments]
    );

    const dateTitle = settlement
        ? `${new Date(settlement.date).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "long",
            year: "numeric",
        })} · ${settlement.worker?.name || settlement.worker?.phone || settlement.workerId}`
        : "Settlement Detail";

    return (
        <main className="p-6 space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5">
                <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h1 className="text-xl font-semibold text-gray-900">{dateTitle}</h1>
                        {settlement ? (
                            <>
                                <span className="rounded-md border border-gray-200 bg-gray-50 px-2.5 py-0.5 font-mono text-xs text-gray-700">
                                    SET-{settlement.id.slice(-6).toUpperCase()}
                                </span>
                                <span
                                    className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${getSettlementBadgeClass(
                                        settlement.status
                                    )}`}
                                >
                                    {settlement.status}
                                </span>
                            </>
                        ) : null}
                    </div>
                    {settlement?.approvedAt ? (
                        <p className="mt-1 text-xs text-gray-500">
                            Approved at: {new Date(settlement.approvedAt).toLocaleString()}
                        </p>
                    ) : settlement?.submittedAt ? (
                        <p className="mt-1 text-xs text-gray-500">
                            Submitted at: {new Date(settlement.submittedAt).toLocaleString()}
                        </p>
                    ) : null}
                </div>

                <Link
                    href="/settlements"
                    className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                    ← Back to Settlements
                </Link>
            </div>

            {loading ? (
                <p className="text-sm text-gray-600">Loading settlement details...</p>
            ) : error && !settlement ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                    {error}
                </div>
            ) : !settlement ? null : (
                <>
                    {/* KPI Breakdown */}
                    <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
                            <p className="text-xs font-medium text-emerald-800">
                                Total Collected
                            </p>
                            <p className="mt-1.5 text-xl font-semibold text-emerald-900">
                                ₹{Number(settlement.totalCollected || 0).toFixed(2)}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-gray-200 bg-white p-4">
                            <p className="text-xs text-gray-500">Total Cash</p>
                            <p className="mt-1.5 text-xl font-semibold text-gray-900">
                                ₹{Number(settlement.totalCash || 0).toFixed(2)}
                            </p>
                        </div>

                        <div className="rounded-2xl border border-gray-200 bg-white p-4">
                            <p className="text-xs text-gray-500">Total UPI / Online</p>
                            <p className="mt-1.5 text-xl font-semibold text-gray-900">
                                ₹{Number(settlement.totalUpi || 0).toFixed(2)}
                            </p>
                        </div>
                    </section>

                    {/* Status & Note Editor */}
                    <form
                        onSubmit={handleSave}
                        className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
                    >
                        <h2 className="text-base font-semibold text-gray-900">
                            Reconciliation & Status Update
                        </h2>

                        <div className="grid gap-4 md:grid-cols-2">
                            <div>
                                <label className="mb-1 block text-xs font-medium text-gray-700">
                                    Settlement Status
                                </label>
                                <select
                                    value={status}
                                    onChange={(e) => setStatus(e.target.value)}
                                    className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
                                >
                                    {EDITABLE_SETTLEMENT_STATUSES.map((st) => (
                                        <option key={st} value={st}>
                                            {st}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="mb-1 block text-xs font-medium text-gray-700">
                                    Note
                                </label>
                                <input
                                    value={note}
                                    onChange={(e) => setNote(e.target.value)}
                                    placeholder="Reconciliation note..."
                                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                                />
                            </div>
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

                        <button
                            type="submit"
                            disabled={saving}
                            className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
                        >
                            {saving ? "Saving..." : "Save Settlement"}
                        </button>
                    </form>

                    {/* Day's Transactions */}
                    <section className="rounded-2xl border border-gray-200 bg-white p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <h2 className="text-base font-semibold text-gray-900">
                                Day Transactions ({payments.length})
                            </h2>
                            <p className="text-xs text-gray-500">
                                Confirmed Paid: ₹{dayPaymentSummary.paidAmount.toFixed(2)} ·
                                Initiated/Unpaid: ₹{dayPaymentSummary.initiatedAmount.toFixed(2)}
                            </p>
                        </div>

                        {payments.length === 0 ? (
                            <p className="mt-3 text-sm text-gray-600">
                                No payment transactions recorded on this date.
                            </p>
                        ) : (
                            <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200">
                                <table className="w-full min-w-[760px] text-left text-sm">
                                    <thead className="bg-gray-50 text-xs uppercase text-gray-600">
                                        <tr>
                                            <th className="px-4 py-2.5">Payment</th>
                                            <th className="px-4 py-2.5">Customer</th>
                                            <th className="px-4 py-2.5">Method</th>
                                            <th className="px-4 py-2.5">Status</th>
                                            <th className="px-4 py-2.5 text-right">Amount</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {payments.map((p) => {
                                            const badge = getPaymentBadge(p.status);
                                            return (
                                                <tr key={p.id} className="border-t border-gray-200">
                                                    <td className="px-4 py-2.5 font-mono text-xs font-semibold text-gray-900">
                                                        <Link
                                                            href={`/payments/${p.id}`}
                                                            className="text-indigo-600 hover:underline"
                                                        >
                                                            {p.paymentNumber}
                                                        </Link>
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        {p.user?.name ||
                                                            p.request?.customerName ||
                                                            p.user?.phone ||
                                                            p.request?.customerPhone ||
                                                            "-"}
                                                    </td>
                                                    <td className="px-4 py-2.5 text-xs text-gray-700">
                                                        {p.method} · {p.purpose}
                                                    </td>
                                                    <td className="px-4 py-2.5">
                                                        <span
                                                            className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                                                        >
                                                            {badge.label}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-2.5 text-right font-semibold text-gray-900">
                                                        ₹{Number(p.amount || 0).toFixed(2)}
                                                    </td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </section>
                </>
            )}
        </main>
    );
}