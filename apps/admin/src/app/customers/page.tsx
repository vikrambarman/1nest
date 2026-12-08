"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { adminOpsRequest } from "@/lib/ops-api";

type CustomerPaymentSummary = {
  amount: string | number;
  status?: string | null;
};

type CustomerItem = {
  id: string;
  name: string | null;
  phone: string;
  email: string | null;
  role: string;
  status: string;
  createdAt: string;
  _count?: {
    requests?: number;
    payments?: number;
  };
  payments?: CustomerPaymentSummary[];
};

function isConfirmedPaid(rawStatus?: string | null): boolean {
  const s = (rawStatus ?? "").trim().toUpperCase();
  return (
    s === "PAID" ||
    s === "SUCCESS" ||
    s === "SUCCEEDED" ||
    s === "COMPLETED" ||
    s === "CAPTURED"
  );
}

function isInitiatedPending(rawStatus?: string | null): boolean {
  const s = (rawStatus ?? "").trim().toUpperCase();
  return s === "INITIATED" || s === "PENDING" || s === "CREATED" || s === "PROCESSING";
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerItem[]>([]);
  const [search, setSearch] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const q = search.trim()
        ? `?search=${encodeURIComponent(search.trim())}`
        : "";
      const data = await adminOpsRequest<CustomerItem[]>(
        `/api/v1/admin/customers${q}`
      );
      setCustomers(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load customers");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const overview = useMemo(() => {
    let totalPaid = 0;
    let totalInitiated = 0;
    for (const c of customers) {
      for (const p of c.payments ?? []) {
        const amt = Number(p.amount || 0);
        if (isConfirmedPaid(p.status)) totalPaid += amt;
        else if (isInitiatedPending(p.status)) totalInitiated += amt;
      }
    }
    return { totalPaid, totalInitiated };
  }, [customers]);

  async function handleCreateCustomer(e: React.FormEvent) {
    e.preventDefault();
    const cleanPhone = phone.trim();
    if (cleanPhone.length < 10) {
      setError("Please enter a valid 10-digit mobile number.");
      return;
    }

    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest<CustomerItem>("/api/v1/admin/customers", {
        method: "POST",
        body: {
          name: name.trim() || undefined,
          phone: cleanPhone,
          email: email.trim() || undefined,
        },
      });
      setName("");
      setPhone("");
      setEmail("");
      setMessage("Customer created.");
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create customer");
    } finally {
      setSaving(false);
    }
  }

  function startEdit(c: CustomerItem) {
    setEditingId(c.id);
    setEditName(c.name ?? "");
    setEditPhone(c.phone ?? "");
    setEditEmail(c.email ?? "");
    setError("");
    setMessage("");
  }

  async function handleUpdateCustomer(id: string) {
    setSaving(true);
    setError("");
    setMessage("");
    try {
      await adminOpsRequest<CustomerItem>(`/api/v1/admin/customers/${id}`, {
        method: "PATCH",
        body: {
          name: editName.trim() || undefined,
          phone: editPhone.trim() || undefined,
          email: editEmail.trim() || undefined,
        },
      });
      setEditingId(null);
      setMessage("Customer updated.");
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to update customer");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteCustomer(id: string) {
    setError("");
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/customers/${id}`, {
        method: "DELETE",
      });
      setMessage("Customer deleted.");
      await loadCustomers();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to delete customer");
    }
  }

  return (
    <main className="p-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Customers</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage customer profiles, requests, and confirmed vs initiated payments.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Search name, phone, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />
          <button
            type="button"
            onClick={loadCustomers}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Search
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 p-4">
          <p className="text-xs text-gray-500">Total Customers</p>
          <p className="mt-1 text-xl font-semibold">{customers.length}</p>
        </div>
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4">
          <p className="text-xs text-emerald-800">Confirmed Paid Volume</p>
          <p className="mt-1 text-xl font-semibold text-emerald-900">
            ₹{overview.totalPaid.toFixed(2)}
          </p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/40 p-4">
          <p className="text-xs text-amber-800">Initiated / Unpaid Volume</p>
          <p className="mt-1 text-xl font-semibold text-amber-900">
            ₹{overview.totalInitiated.toFixed(2)}
          </p>
        </div>
      </div>

      <form
        onSubmit={handleCreateCustomer}
        className="grid grid-cols-1 gap-4 rounded-2xl border border-gray-200 p-4 md:grid-cols-4"
      >
        <input
          type="text"
          placeholder="Customer Name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <input
          type="tel"
          required
          placeholder="10-digit Mobile"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <input
          type="email"
          placeholder="Email (optional)"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
        />
        <button
          type="submit"
          disabled={saving}
          className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Add Customer"}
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
        <p className="text-sm text-gray-600">Loading customers...</p>
      ) : customers.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 p-6 text-sm text-gray-600">
          No customers found.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200">
          <table className="w-full min-w-[980px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Email</th>
                <th className="px-4 py-3">Requests</th>
                <th className="px-4 py-3">Paid</th>
                <th className="px-4 py-3">Unpaid / Initiated</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => {
                const isEditing = editingId === c.id;
                const paidTotal = (c.payments ?? [])
                  .filter((p) => isConfirmedPaid(p.status))
                  .reduce((sum, p) => sum + Number(p.amount || 0), 0);
                const initiatedTotal = (c.payments ?? [])
                  .filter((p) => isInitiatedPending(p.status))
                  .reduce((sum, p) => sum + Number(p.amount || 0), 0);

                return (
                  <tr key={c.id} className="border-t border-gray-200">
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1 text-sm"
                        />
                      ) : (
                        <div>
                          <p className="font-medium text-gray-900">
                            {c.name || "Customer"}
                          </p>
                          <p className="font-mono text-[11px] text-gray-500">
                            CUST-{c.id.slice(-6).toUpperCase()}
                          </p>
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1 text-sm"
                        />
                      ) : (
                        c.phone
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {isEditing ? (
                        <input
                          value={editEmail}
                          onChange={(e) => setEditEmail(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-2.5 py-1 text-sm"
                        />
                      ) : (
                        c.email ?? "-"
                      )}
                    </td>
                    <td className="px-4 py-3">{c._count?.requests ?? 0}</td>
                    <td className="px-4 py-3 font-semibold text-emerald-700">
                      ₹{paidTotal.toFixed(2)}
                    </td>
                    <td className="px-4 py-3">
                      {initiatedTotal > 0 ? (
                        <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-800">
                          ₹{initiatedTotal.toFixed(2)}
                        </span>
                      ) : (
                        <span className="text-xs text-gray-400">₹0.00</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <Link
                          href={`/customers/${c.id}`}
                          className="font-medium text-indigo-600 hover:underline"
                        >
                          View
                        </Link>
                        {isEditing ? (
                          <>
                            <button
                              type="button"
                              onClick={() => handleUpdateCustomer(c.id)}
                              className="font-medium text-emerald-700 hover:underline"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="text-gray-600 hover:underline"
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => startEdit(c)}
                              className="text-gray-800 hover:underline"
                            >
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomer(c.id)}
                              className="text-red-600 hover:underline"
                            >
                              Delete
                            </button>
                          </>
                        )}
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