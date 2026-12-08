"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminOpsRequest } from "@/lib/ops-api";
import { summarizePayments } from "@/lib/payment-summary";

type RequestPaymentSummary = {
  id: string;
  amount: string | number;
  status?: string | null;
};

type ServiceOption = {
  id: string;
  name: string;
};

type RequestRow = {
  id: string;
  reference: string;
  serviceId: string;
  userId?: string | null;
  status: string;
  source: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string | null;
  customerAddress?: string | null;
  createdAt: string;
  service?: {
    id?: string;
    name?: string | null;
  } | null;
  _count?: {
    estimates?: number;
    payments?: number;
    jobs?: number;
  };
  payments?: RequestPaymentSummary[];
};

const REQUEST_STATUSES = [
  "ALL",
  "NEW",
  "CONTACTED",
  "VISIT_SCHEDULED",
  "VISIT_COMPLETED",
  "ESTIMATE_SENT",
  "ESTIMATE_APPROVED",
  "ESTIMATE_REJECTED",
  "WORK_IN_PROGRESS",
  "COMPLETED",
  "PAYMENT_PENDING",
  "CLOSED",
  "CANCELLED",
] as const;

function getRequestBadgeClass(status?: string) {
  const s = (status ?? "").toUpperCase();
  if (s === "COMPLETED" || s === "CLOSED") {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (s === "CANCELLED" || s === "ESTIMATE_REJECTED") {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (s === "PAYMENT_PENDING" || s === "ESTIMATE_SENT") {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  if (
    s === "WORK_IN_PROGRESS" ||
    s === "ESTIMATE_APPROVED" ||
    s === "VISIT_SCHEDULED" ||
    s === "VISIT_COMPLETED" ||
    s === "CONTACTED"
  ) {
    return "border-indigo-200 bg-indigo-50 text-indigo-700";
  }
  return "border-sky-200 bg-sky-50 text-sky-700";
}

export default function AdminRequestsPage() {
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [services, setServices] = useState<ServiceOption[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [search, setSearch] = useState("");

  const [serviceId, setServiceId] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (statusFilter && statusFilter !== "ALL") {
        params.set("status", statusFilter);
      }
      if (search.trim()) {
        params.set("search", search.trim());
      }
      const query = params.toString() ? `?${params.toString()}` : "";

      const [reqData, srvData] = await Promise.all([
        adminOpsRequest<RequestRow[]>(`/api/v1/admin/requests${query}`),
        adminOpsRequest<ServiceOption[]>("/api/v1/admin/services").catch(
          () => []
        ),
      ]);

      const list = Array.isArray(reqData) ? reqData : [];
      const srvList = Array.isArray(srvData) ? srvData : [];
      setRequests(list);
      setServices(srvList);
      if (srvList.length > 0 && !serviceId) {
        setServiceId(srvList[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load service requests"
      );
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, serviceId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const overview = useMemo(() => {
    let openCount = 0;
    let inProgressCount = 0;
    let completedCount = 0;
    const seenPayments = new Set<string>();
    const allPayments: RequestPaymentSummary[] = [];

    for (const r of requests) {
      const st = (r.status ?? "").toUpperCase();
      if (st === "NEW" || st === "CONTACTED") openCount += 1;
      else if (st === "COMPLETED" || st === "CLOSED") completedCount += 1;
      else if (st !== "CANCELLED") inProgressCount += 1;

      for (const p of r.payments ?? []) {
        if (p.id && seenPayments.has(p.id)) continue;
        if (p.id) seenPayments.add(p.id);
        allPayments.push(p);
      }
    }

    const pay = summarizePayments(allPayments);
    return {
      total: requests.length,
      openCount,
      inProgressCount,
      completedCount,
      paidAmount: pay.paidAmount,
    };
  }, [requests]);

  async function handleCreateRequest(e: React.FormEvent) {
    e.preventDefault();
    const cleanPhone = customerPhone.trim();
    if (!serviceId) {
      setError("Please select a service.");
      return;
    }
    if (!customerName.trim()) {
      setError("Please enter customer name.");
      return;
    }
    if (cleanPhone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest("/api/v1/admin/requests", {
        method: "POST",
        body: {
          serviceId,
          customerName: customerName.trim(),
          customerPhone: cleanPhone,
          customerEmail: customerEmail.trim() || undefined,
          customerAddress: customerAddress.trim() || undefined,
          notes: notes.trim() || undefined,
          source: "ADMIN",
        },
      });
      setCustomerName("");
      setCustomerPhone("");
      setCustomerEmail("");
      setCustomerAddress("");
      setNotes("");
      setMessage("Service request created.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create service request"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteRequest(id: string) {
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/requests/${id}`, {
        method: "DELETE",
      });
      setMessage("Service request deleted.");
      await loadData();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete service request"
      );
    }
  }

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Service Requests</h1>
          <p className="mt-1 text-sm text-gray-600">
            Track incoming service inquiries, estimates, jobs, and confirmed payments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            {REQUEST_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st === "ALL" ? "All Statuses" : st}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Search ref, name, phone, service..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />

          <button
            type="button"
            onClick={loadData}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Search
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Total Requests</p>
          <p className="mt-1 text-xl font-semibold">{overview.total}</p>
        </div>
        <div className="rounded-2xl border border-sky-200 bg-sky-50/40 p-4">
          <p className="text-xs text-sky-800">New / Contacted</p>
          <p className="mt-1 text-xl font-semibold text-sky-900">
            {overview.openCount}
          </p>
        </div>
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-4">
          <p className="text-xs text-indigo-800">Active / Pipeline</p>
          <p className="mt-1 text-xl font-semibold text-indigo-900">
            {overview.inProgressCount}
          </p>
        </div>
        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Completed / Closed</p>
          <p className="mt-1 text-xl font-semibold">{overview.completedCount}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs text-emerald-800">Confirmed Paid</p>
          <p className="mt-1 text-xl font-semibold text-emerald-900">
            ₹{overview.paidAmount.toFixed(2)}
          </p>
        </div>
      </div>

      {/* Create Request Form */}
      <form
        onSubmit={handleCreateRequest}
        className="grid grid-cols-1 gap-3 rounded-2xl border border-gray-200 p-4 md:grid-cols-6"
      >
        <select
          value={serviceId}
          onChange={(e) => setServiceId(e.target.value)}
          className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
        >
          <option value="">Select Service</option>
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>

        <input
          type="text"
          required
          placeholder="Customer Name"
          value={customerName}
          onChange={(e) => setCustomerName(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />

        <input
          type="tel"
          required
          placeholder="10-digit Mobile"
          value={customerPhone}
          onChange={(e) => setCustomerPhone(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />

        <input
          type="text"
          placeholder="Address (optional)"
          value={customerAddress}
          onChange={(e) => setCustomerAddress(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />

        <input
          type="text"
          placeholder="Notes (optional)"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />

        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "New Request"}
        </button>
      </form>

      {message ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {message}
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {loading ? (
        <p className="text-sm text-gray-600">Loading service requests...</p>
      ) : requests.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          No service requests found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Pipeline</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => {
                const paySummary = summarizePayments(r.payments ?? []);
                return (
                  <tr key={r.id} className="border-t border-gray-200">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-semibold text-gray-900">
                        {r.reference}
                      </p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        {r.source} ·{" "}
                        {new Date(r.createdAt).toLocaleDateString()}
                      </p>
                    </td>

                    <td className="px-4 py-3 font-medium text-gray-900">
                      {r.service?.name ?? "Service"}
                    </td>

                    <td className="px-4 py-3">
                      <p className="font-medium text-gray-900">
                        {r.customerName}
                      </p>
                      <p className="text-xs text-gray-500">
                        {r.customerPhone}
                      </p>
                    </td>

                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${getRequestBadgeClass(
                          r.status
                        )}`}
                      >
                        {r.status}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-xs text-gray-600">
                      {r._count?.estimates ?? 0} est · {r._count?.jobs ?? 0}{" "}
                      jobs · {r._count?.payments ?? 0} pay
                    </td>

                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      ₹{paySummary.paidAmount.toFixed(2)}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/requests/${r.id}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          View
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleDeleteRequest(r.id)}
                          className="text-red-600 hover:underline"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}