"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { adminOpsRequest } from "@/lib/ops-api";

type CategoryOption = {
  id: string;
  name: string;
};

type ServiceFieldItem = {
  id: string;
  serviceId: string;
  key: string;
  label: string;
  type: string;
  required: boolean;
  sortOrder: number;
  isActive: boolean;
};

type RecentRequestItem = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  customerPhone: string;
  createdAt: string;
};

type ServiceDetail = {
  id: string;
  slug: string;
  categoryId: string;
  name: string;
  shortDescription?: string | null;
  description?: string | null;
  tier: string;
  executionType: string;
  collectionType: string;
  visitFee?: string | number | null;
  cancellationFee?: string | number | null;
  basePrice?: string | number | null;
  gstEnabled: boolean;
  gstRate?: string | number | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  category?: { id: string; name: string; slug: string } | null;
  fields?: ServiceFieldItem[];
  requests?: RecentRequestItem[];
  _count?: { requests: number; fields: number };
};

const TIERS = ["TIER1", "TIER2", "TIER3"] as const;
const EXEC_TYPES = ["IN_HOUSE", "VENDOR", "MIXED"] as const;
const COLLECTION_TYPES = ["COMPANY_COLLECTS", "VENDOR_COLLECTS"] as const;
const FIELD_TYPES = [
  "TEXT",
  "TEXTAREA",
  "NUMBER",
  "DATE",
  "TIME",
  "DROPDOWN",
  "YES_NO",
  "PHONE",
  "EMAIL",
] as const;

export default function AdminServiceDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const serviceId = params?.id ?? "";

  const [service, setService] = useState<ServiceDetail | null>(null);
  const [categories, setCategories] = useState<CategoryOption[]>([]);

  // Edit Form State
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [shortDescription, setShortDescription] = useState("");
  const [description, setDescription] = useState("");
  const [tier, setTier] = useState("TIER1");
  const [executionType, setExecutionType] = useState("IN_HOUSE");
  const [collectionType, setCollectionType] = useState("COMPANY_COLLECTS");
  const [basePrice, setBasePrice] = useState("");
  const [visitFee, setVisitFee] = useState("");
  const [cancellationFee, setCancellationFee] = useState("");
  const [gstEnabled, setGstEnabled] = useState(false);
  const [gstRate, setGstRate] = useState("18");
  const [sortOrder, setSortOrder] = useState("0");
  const [isActive, setIsActive] = useState(true);

  // Add/Update Field Form
  const [fieldLabel, setFieldLabel] = useState("");
  const [fieldKey, setFieldKey] = useState("");
  const [fieldType, setFieldType] = useState("TEXT");
  const [fieldRequired, setFieldRequired] = useState(false);
  const [fieldSortOrder, setFieldSortOrder] = useState("0");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingField, setSavingField] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearNoticeTimer = useCallback(() => {
    if (noticeTimerRef.current) {
      clearTimeout(noticeTimerRef.current);
      noticeTimerRef.current = null;
    }
  }, []);

  const showNotice = useCallback(
    (text: string) => {
      clearNoticeTimer();
      setMessage(text);
      noticeTimerRef.current = setTimeout(() => {
        setMessage("");
        noticeTimerRef.current = null;
      }, 3000);
    },
    [clearNoticeTimer]
  );

  useEffect(() => {
    return () => {
      clearNoticeTimer();
    };
  }, [clearNoticeTimer]);

  const loadService = useCallback(async () => {
    if (!serviceId) return;
    setLoading(true);
    setError("");
    try {
      const [svcData, catData] = await Promise.all([
        adminOpsRequest<ServiceDetail>(`/api/v1/admin/services/${serviceId}`),
        adminOpsRequest<CategoryOption[]>("/api/v1/admin/service-categories"),
      ]);

      setService(svcData);
      setCategories(Array.isArray(catData) ? catData : []);

      setName(svcData.name ?? "");
      setCategoryId(svcData.categoryId ?? "");
      setShortDescription(svcData.shortDescription ?? "");
      setDescription(svcData.description ?? "");
      setTier(svcData.tier ?? "TIER1");
      setExecutionType(svcData.executionType ?? "IN_HOUSE");
      setCollectionType(svcData.collectionType ?? "COMPANY_COLLECTS");
      setBasePrice(
        svcData.basePrice !== null && svcData.basePrice !== undefined
          ? String(svcData.basePrice)
          : ""
      );
      setVisitFee(
        svcData.visitFee !== null && svcData.visitFee !== undefined
          ? String(svcData.visitFee)
          : ""
      );
      setCancellationFee(
        svcData.cancellationFee !== null &&
          svcData.cancellationFee !== undefined
          ? String(svcData.cancellationFee)
          : ""
      );
      setGstEnabled(Boolean(svcData.gstEnabled));
      setGstRate(
        svcData.gstRate !== null && svcData.gstRate !== undefined
          ? String(svcData.gstRate)
          : "18"
      );
      setSortOrder(String(svcData.sortOrder ?? 0));
      setIsActive(Boolean(svcData.isActive));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load service details"
      );
    } finally {
      setLoading(false);
    }
  }, [serviceId]);

  useEffect(() => {
    loadService();
  }, [loadService]);

  async function handleSaveService(e: React.FormEvent) {
    e.preventDefault();
    if (!serviceId || !name.trim()) return;

    setSaving(true);
    setError("");
    clearNoticeTimer();
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/services/${serviceId}`, {
        method: "PATCH",
        body: {
          name: name.trim(),
          categoryId,
          shortDescription: shortDescription.trim() || null,
          description: description.trim() || null,
          tier,
          executionType,
          collectionType,
          basePrice: basePrice !== "" ? Number(basePrice) : null,
          visitFee: visitFee !== "" ? Number(visitFee) : null,
          cancellationFee:
            cancellationFee !== "" ? Number(cancellationFee) : null,
          gstEnabled,
          gstRate: gstEnabled ? Number(gstRate || 18) : null,
          sortOrder: Number(sortOrder || 0),
          isActive,
        },
      });
      await loadService();
      showNotice("Service configuration saved.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to save service changes"
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveField(e: React.FormEvent) {
    e.preventDefault();
    if (!serviceId || !fieldLabel.trim()) return;

    setSavingField(true);
    setError("");
    clearNoticeTimer();
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/services/${serviceId}/fields`, {
        method: "POST",
        body: {
          label: fieldLabel.trim(),
          key: fieldKey.trim() || undefined,
          type: fieldType,
          required: fieldRequired,
          sortOrder: Number(fieldSortOrder || 0),
        },
      });
      setFieldLabel("");
      setFieldKey("");
      setFieldRequired(false);
      setFieldSortOrder("0");
      await loadService();
      showNotice("Form field saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save field");
    } finally {
      setSavingField(false);
    }
  }

  async function handleDeleteService() {
    if (!serviceId) return;
    setDeleting(true);
    setError("");
    clearNoticeTimer();
    setMessage("");
    try {
      await adminOpsRequest(`/api/v1/admin/services/${serviceId}`, {
        method: "DELETE",
      });
      router.push("/services");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete service"
      );
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <main className="p-6">
        <p className="text-sm text-gray-600">Loading service details...</p>
      </main>
    );
  }

  if (!service) {
    return (
      <main className="p-6 space-y-4">
        <Link
          href="/services"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          ← Back to Services
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error || "Service not found."}
        </div>
      </main>
    );
  }

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            href="/services"
            className="text-xs font-medium text-indigo-600 hover:underline"
          >
            ← Back to Services
          </Link>
          <div className="mt-1.5 flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-gray-900">
              {service.name}
            </h1>
            <span
              className={`rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                service.isActive
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : "border-gray-200 bg-gray-100 text-gray-600"
              }`}
            >
              {service.isActive ? "ACTIVE" : "INACTIVE"}
            </span>
          </div>
          <p className="mt-1 font-mono text-xs text-gray-500">
            /{service.slug} · {service.category?.name ?? "Uncategorized"} ·{" "}
            {service._count?.requests ?? 0} total requests
          </p>
        </div>

        <button
          type="button"
          onClick={handleDeleteService}
          disabled={deleting || (service._count?.requests ?? 0) > 0}
          title={
            (service._count?.requests ?? 0) > 0
              ? "Services with existing requests cannot be deleted"
              : "Delete service"
          }
          className="rounded-xl border border-red-200 bg-white px-3.5 py-2 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
          {deleting ? "Deleting..." : "Delete Service"}
        </button>
      </div>

      {message ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <span>{message}</span>
          <button
            type="button"
            onClick={() => {
              clearNoticeTimer();
              setMessage("");
            }}
            className="rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
          >
            Dismiss
          </button>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {/* Edit Service Configuration */}
      <form
        onSubmit={handleSaveService}
        className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-gray-900">
          Service Settings & Pricing
        </h2>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Service Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Category
            </label>
            <select
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Service Tier
            </label>
            <select
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
            >
              {TIERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Execution Type
            </label>
            <select
              value={executionType}
              onChange={(e) => setExecutionType(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
            >
              {EXEC_TYPES.map((ex) => (
                <option key={ex} value={ex}>
                  {ex}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Collection Type
            </label>
            <select
              value={collectionType}
              onChange={(e) => setCollectionType(e.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
            >
              {COLLECTION_TYPES.map((ct) => (
                <option key={ct} value={ct}>
                  {ct}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Base Price (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={basePrice}
              onChange={(e) => setBasePrice(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Visit Fee (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={visitFee}
              onChange={(e) => setVisitFee(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Cancellation Fee (₹)
            </label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={cancellationFee}
              onChange={(e) => setCancellationFee(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Sort Order
            </label>
            <input
              type="number"
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
              <input
                type="checkbox"
                checked={gstEnabled}
                onChange={(e) => setGstEnabled(e.target.checked)}
              />
              GST Enabled
            </label>
          </div>

          {gstEnabled ? (
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                GST Rate (%)
              </label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={gstRate}
                onChange={(e) => setGstRate(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
              />
            </div>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Short Description
            </label>
            <input
              type="text"
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Full Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
            />
            Service is Active & Visible in Catalog
          </label>

          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-gray-900 px-5 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </form>

      {/* Dynamic Form Fields */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-gray-900">
            Dynamic Request Fields ({service.fields?.length ?? 0})
          </h2>
          <p className="text-xs text-gray-500">
            Fields displayed to customers when submitting a request for this service.
          </p>
        </div>

        <form
          onSubmit={handleSaveField}
          className="grid grid-cols-1 gap-3 md:grid-cols-6"
        >
          <input
            type="text"
            required
            placeholder="Label (e.g. Appliance Brand)"
            value={fieldLabel}
            onChange={(e) => setFieldLabel(e.target.value)}
            className="md:col-span-2 rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
          />
          <input
            type="text"
            placeholder="Key (optional)"
            value={fieldKey}
            onChange={(e) => setFieldKey(e.target.value)}
            className="rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
          />
          <select
            value={fieldType}
            onChange={(e) => setFieldType(e.target.value)}
            className="rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
          >
            {FIELD_TYPES.map((ft) => (
              <option key={ft} value={ft}>
                {ft}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 px-2 text-xs font-medium text-gray-700">
            <input
              type="checkbox"
              checked={fieldRequired}
              onChange={(e) => setFieldRequired(e.target.checked)}
            />
            Required
          </label>
          <button
            type="submit"
            disabled={savingField}
            className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
          >
            {savingField ? "Saving..." : "Add / Update Field"}
          </button>
        </form>

        {(service.fields ?? []).length === 0 ? (
          <p className="text-xs text-gray-500">
            No dynamic fields configured yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 uppercase text-gray-600">
                <tr>
                  <th className="px-4 py-2.5">Label</th>
                  <th className="px-4 py-2.5">Key</th>
                  <th className="px-4 py-2.5">Type</th>
                  <th className="px-4 py-2.5">Required</th>
                  <th className="px-4 py-2.5">Order</th>
                </tr>
              </thead>
              <tbody>
                {(service.fields ?? []).map((f) => (
                  <tr key={f.id} className="border-t border-gray-200">
                    <td className="px-4 py-2.5 font-medium text-gray-900">
                      {f.label}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-gray-600">
                      {f.key}
                    </td>
                    <td className="px-4 py-2.5">{f.type}</td>
                    <td className="px-4 py-2.5">
                      {f.required ? "Yes" : "No"}
                    </td>
                    <td className="px-4 py-2.5">{f.sortOrder}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Requests for this Service */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3">
        <h2 className="text-base font-semibold text-gray-900">
          Recent Requests ({service.requests?.length ?? 0})
        </h2>
        {(service.requests ?? []).length === 0 ? (
          <p className="text-xs text-gray-500">
            No requests received for this service yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-gray-200">
            <table className="w-full text-left text-xs">
              <thead className="bg-gray-50 uppercase text-gray-600">
                <tr>
                  <th className="px-4 py-2.5">Reference</th>
                  <th className="px-4 py-2.5">Customer</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5">Created</th>
                  <th className="px-4 py-2.5">Action</th>
                </tr>
              </thead>
              <tbody>
                {(service.requests ?? []).map((req) => (
                  <tr key={req.id} className="border-t border-gray-200">
                    <td className="px-4 py-2.5 font-mono font-semibold text-gray-900">
                      {req.reference}
                    </td>
                    <td className="px-4 py-2.5">
                      {req.customerName} ({req.customerPhone})
                    </td>
                    <td className="px-4 py-2.5">{req.status}</td>
                    <td className="px-4 py-2.5 text-gray-500">
                      {new Date(req.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-2.5">
                      <Link
                        href={`/requests/${req.id}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        Open Request
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}