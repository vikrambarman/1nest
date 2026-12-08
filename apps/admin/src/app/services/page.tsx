"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { adminOpsRequest } from "@/lib/ops-api";
import Link from "next/link";

type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  description?: string | null;
  sortOrder: number;
  isActive: boolean;
  _count?: { services: number };
};

type ServiceFieldRow = {
  id: string;
  serviceId: string;
  key: string;
  label: string;
  type: string;
  required: boolean;
  sortOrder: number;
  isActive: boolean;
};

type ServiceRow = {
  id: string;
  slug: string;
  categoryId: string;
  name: string;
  shortDescription?: string | null;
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
  category?: { id: string; name: string; slug: string } | null;
  fields?: ServiceFieldRow[];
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

export default function AdminServicesPage() {
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [services, setServices] = useState<ServiceRow[]>([]);

  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [categoryFilter, setCategoryFilter] = useState("ALL");

  // New Category Form
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");

  // New Service Form
  const [svcCategoryId, setSvcCategoryId] = useState("");
  const [svcName, setSvcName] = useState("");
  const [svcShortDesc, setSvcShortDesc] = useState("");
  const [svcTier, setSvcTier] = useState<string>("TIER1");
  const [svcExecType, setSvcExecType] = useState<string>("IN_HOUSE");
  const [svcCollectionType, setSvcCollectionType] =
    useState<string>("COMPANY_COLLECTS");
  const [svcBasePrice, setSvcBasePrice] = useState("");
  const [svcVisitFee, setSvcVisitFee] = useState("");
  const [svcGstEnabled, setSvcGstEnabled] = useState(false);
  const [svcGstRate, setSvcGstRate] = useState("18");

  // Dynamic Field Drawer / Panel State
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(
    null
  );
  const [fieldLabel, setFieldLabel] = useState("");
  const [fieldKey, setFieldKey] = useState("");
  const [fieldType, setFieldType] = useState<string>("TEXT");
  const [fieldRequired, setFieldRequired] = useState(false);

  const [loading, setLoading] = useState(true);
  const [savingCat, setSavingCat] = useState(false);
  const [savingSvc, setSavingSvc] = useState(false);
  const [savingField, setSavingField] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const noticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const svcCategoryIdRef = useRef(svcCategoryId);
  svcCategoryIdRef.current = svcCategoryId;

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

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (tierFilter !== "ALL") params.set("tier", tierFilter);
      if (categoryFilter !== "ALL") params.set("categoryId", categoryFilter);

      const [catRes, svcRes] = await Promise.all([
        adminOpsRequest<CategoryRow[]>("/api/v1/admin/service-categories"),
        adminOpsRequest<ServiceRow[]>(
          `/api/v1/admin/services${params.toString() ? `?${params.toString()}` : ""}`
        ),
      ]);

      const catList = Array.isArray(catRes) ? catRes : [];
      const svcList = Array.isArray(svcRes) ? svcRes : [];
      setCategories(catList);
      setServices(svcList);
      if (catList.length > 0 && !svcCategoryIdRef.current) {
        setSvcCategoryId(catList[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load service catalog"
      );
    } finally {
      setLoading(false);
    }
  }, [search, tierFilter, categoryFilter]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const activeService = useMemo(
    () => services.find((s) => s.id === selectedServiceId) ?? null,
    [services, selectedServiceId]
  );

  async function handleCreateCategory(e: React.FormEvent) {
    e.preventDefault();
    if (!catName.trim()) {
      setError("Category name is required.");
      return;
    }

    setSavingCat(true);
    setError("");
    clearNoticeTimer();
    setMessage("");
    try {
      const created = await adminOpsRequest<CategoryRow>(
        "/api/v1/admin/service-categories",
        {
          method: "POST",
          body: {
            name: catName.trim(),
            description: catDesc.trim() || undefined,
          },
        }
      );
      setCatName("");
      setCatDesc("");
      if (created?.id) setSvcCategoryId(created.id);
      await loadCatalog();
      showNotice("Category created.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create category"
      );
    } finally {
      setSavingCat(false);
    }
  }

  async function handleCreateService(e: React.FormEvent) {
    e.preventDefault();
    if (!svcCategoryId || !svcName.trim()) {
      setError("Please select a category and enter a service name.");
      return;
    }

    setSavingSvc(true);
    setError("");
    clearNoticeTimer();
    setMessage("");
    try {
      await adminOpsRequest("/api/v1/admin/services", {
        method: "POST",
        body: {
          categoryId: svcCategoryId,
          name: svcName.trim(),
          shortDescription: svcShortDesc.trim() || undefined,
          tier: svcTier,
          executionType: svcExecType,
          collectionType: svcCollectionType,
          basePrice: svcBasePrice !== "" ? Number(svcBasePrice) : null,
          visitFee: svcVisitFee !== "" ? Number(svcVisitFee) : null,
          gstEnabled: svcGstEnabled,
          gstRate: svcGstEnabled ? Number(svcGstRate || 18) : null,
        },
      });
      setSvcName("");
      setSvcShortDesc("");
      setSvcBasePrice("");
      setSvcVisitFee("");
      await loadCatalog();
      showNotice("Service created.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to create service"
      );
    } finally {
      setSavingSvc(false);
    }
  }

  async function handleToggleServiceActive(svc: ServiceRow) {
    setError("");
    clearNoticeTimer();
    setMessage("");
    const nextActive = !svc.isActive;
    try {
      await adminOpsRequest(`/api/v1/admin/services/${svc.id}`, {
        method: "PATCH",
        body: { isActive: nextActive },
      });
      await loadCatalog();
      showNotice(
        `${svc.name} marked as ${nextActive ? "ACTIVE" : "INACTIVE"}.`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to update service status"
      );
    }
  }

  async function handleAddField(e: React.FormEvent) {
    e.preventDefault();
    if (!activeService || !fieldLabel.trim()) {
      setError("Select a service and enter a field label.");
      return;
    }

    setSavingField(true);
    setError("");
    clearNoticeTimer();
    setMessage("");
    try {
      await adminOpsRequest(
        `/api/v1/admin/services/${activeService.id}/fields`,
        {
          method: "POST",
          body: {
            label: fieldLabel.trim(),
            key: fieldKey.trim() || undefined,
            type: fieldType,
            required: fieldRequired,
          },
        }
      );
      const targetName = activeService.name;
      setFieldLabel("");
      setFieldKey("");
      setFieldRequired(false);
      await loadCatalog();
      showNotice(`Field added to ${targetName}.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to add field");
    } finally {
      setSavingField(false);
    }
  }

  return (
    <main className="p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold">Service Management</h1>
          <p className="mt-1 text-sm text-gray-600">
            Configure categories, service tiers, pricing/GST rules, and dynamic request fields.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={tierFilter}
            onChange={(e) => setTierFilter(e.target.value)}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-sm"
          >
            <option value="ALL">All Tiers</option>
            {TIERS.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>

          <input
            type="text"
            placeholder="Search service or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm"
          />

          <button
            type="button"
            onClick={loadCatalog}
            className="rounded-xl border border-gray-200 px-3.5 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>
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

      {/* Create Category & Create Service Forms */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* New Category */}
        <form
          onSubmit={handleCreateCategory}
          className="rounded-2xl border border-gray-200 bg-white p-5 space-y-3"
        >
          <h2 className="text-base font-semibold text-gray-900">
            New Service Category
          </h2>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Category Name
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Plumbing, Electrical"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-gray-700">
              Description (optional)
            </label>
            <input
              type="text"
              placeholder="Short category summary..."
              value={catDesc}
              onChange={(e) => setCatDesc(e.target.value)}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={savingCat}
            className="w-full rounded-xl border border-gray-900 bg-white px-4 py-2 text-sm font-medium text-gray-900 hover:bg-gray-50 disabled:opacity-50"
          >
            {savingCat ? "Saving..." : "Add Category"}
          </button>

          <div className="pt-2 border-t border-gray-100">
            <p className="text-xs font-medium text-gray-500">
              Categories ({categories.length})
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <span
                  key={c.id}
                  className="rounded-lg border border-gray-200 bg-gray-50 px-2.5 py-1 text-xs text-gray-700"
                >
                  {c.name} ({c._count?.services ?? 0})
                </span>
              ))}
            </div>
          </div>
        </form>

        {/* New Service */}
        <form
          onSubmit={handleCreateService}
          className="lg:col-span-2 rounded-2xl border border-gray-200 bg-white p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-gray-900">
            Create Service
          </h2>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Category
              </label>
              <select
                required
                value={svcCategoryId}
                onChange={(e) => setSvcCategoryId(e.target.value)}
                className="w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2 text-sm"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Service Name
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Split AC Servicing"
                value={svcName}
                onChange={(e) => setSvcName(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Service Tier
              </label>
              <select
                value={svcTier}
                onChange={(e) => setSvcTier(e.target.value)}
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

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-gray-700">
                Execution Type
              </label>
              <select
                value={svcExecType}
                onChange={(e) => setSvcExecType(e.target.value)}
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
                value={svcCollectionType}
                onChange={(e) => setSvcCollectionType(e.target.value)}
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
                placeholder="0.00"
                value={svcBasePrice}
                onChange={(e) => setSvcBasePrice(e.target.value)}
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
                placeholder="0.00"
                value={svcVisitFee}
                onChange={(e) => setSvcVisitFee(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <label className="flex items-center gap-2 text-xs font-medium text-gray-700">
                <input
                  type="checkbox"
                  checked={svcGstEnabled}
                  onChange={(e) => setSvcGstEnabled(e.target.checked)}
                />
                GST Enabled
              </label>

              {svcGstEnabled ? (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-600">GST %:</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={svcGstRate}
                    onChange={(e) => setSvcGstRate(e.target.value)}
                    className="w-20 rounded-lg border border-gray-300 px-2.5 py-1 text-xs"
                  />
                </div>
              ) : null}

              <input
                type="text"
                placeholder="Short description..."
                value={svcShortDesc}
                onChange={(e) => setSvcShortDesc(e.target.value)}
                className="rounded-xl border border-gray-300 px-3 py-1.5 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={savingSvc}
              className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {savingSvc ? "Creating..." : "Create Service"}
            </button>
          </div>
        </form>
      </div>

      {/* Services Table */}
      {loading ? (
        <p className="text-sm text-gray-600">Loading services...</p>
      ) : services.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-600">
          No services found. Create a category and service above.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white">
          <table className="w-full min-w-[1060px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-600">
              <tr>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Category & Tier</th>
                <th className="px-4 py-3">Mode</th>
                <th className="px-4 py-3 text-right">Pricing / GST</th>
                <th className="px-4 py-3">Fields</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((svc) => (
                <tr key={svc.id} className="border-t border-gray-200">
                  <td className="px-4 py-3">
                    <Link
                      href={`/services/${svc.id}`}
                      className="font-medium text-gray-900 hover:text-indigo-600 hover:underline"
                    >
                      {svc.name}
                    </Link>
                    <p className="font-mono text-xs text-gray-500">/{svc.slug}</p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-medium text-gray-800">
                      {svc.category?.name || "-"}
                    </p>
                    <span className="mt-1 inline-flex rounded-md border border-gray-200 bg-gray-50 px-2 py-0.5 text-[11px] font-medium text-gray-700">
                      {svc.tier}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-600">
                    <p>{svc.executionType}</p>
                    <p className="text-gray-400">{svc.collectionType}</p>
                  </td>
                  <td className="px-4 py-3 text-right text-xs">
                    <p className="font-semibold text-gray-900">
                      {svc.basePrice !== null && svc.basePrice !== undefined
                        ? `Base ₹${Number(svc.basePrice).toFixed(2)}`
                        : "Quote / Custom"}
                    </p>
                    <p className="text-gray-500">
                      {svc.visitFee !== null && svc.visitFee !== undefined
                        ? `Visit ₹${Number(svc.visitFee).toFixed(2)}`
                        : "No visit fee"}
                      {svc.gstEnabled
                        ? ` · GST ${Number(svc.gstRate ?? 18)}%`
                        : " · No GST"}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-700">
                    {svc.fields?.length ?? svc._count?.fields ?? 0} fields ·{" "}
                    {svc._count?.requests ?? 0} req
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        svc.isActive
                          ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                          : "border-gray-200 bg-gray-100 text-gray-600"
                      }`}
                    >
                      {svc.isActive ? "ACTIVE" : "INACTIVE"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div className="flex items-center gap-3">
                      <Link
                        href={`/services/${svc.id}`}
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        Details
                      </Link>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedServiceId(
                            selectedServiceId === svc.id ? null : svc.id
                          )
                        }
                        className="font-medium text-indigo-600 hover:underline"
                      >
                        {selectedServiceId === svc.id
                          ? "Hide Fields"
                          : "Fields"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleServiceActive(svc)}
                        className="font-medium text-gray-700 hover:underline"
                      >
                        {svc.isActive ? "Disable" : "Enable"}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Selected Service Dynamic Fields Manager */}
      {activeService ? (
        <section className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                Dynamic Form Fields · {activeService.name}
              </h2>
              <p className="text-xs text-gray-500">
                Configure custom intake fields collected when a customer books this service.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedServiceId(null)}
              className="rounded-lg border border-gray-200 px-3 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50"
            >
              Close
            </button>
          </div>

          <form
            onSubmit={handleAddField}
            className="grid grid-cols-1 gap-3 md:grid-cols-5"
          >
            <input
              type="text"
              required
              placeholder="Field label (e.g. AC Tonnage)"
              value={fieldLabel}
              onChange={(e) => setFieldLabel(e.target.value)}
              className="rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Key (optional, auto-slug)"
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
              Required Field
            </label>
            <button
              type="submit"
              disabled={savingField}
              className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {savingField ? "Saving..." : "Save Field"}
            </button>
          </form>

          <div className="flex flex-wrap gap-2 pt-2">
            {(activeService.fields ?? []).length === 0 ? (
              <p className="text-xs text-gray-500">
                No custom fields configured for this service yet.
              </p>
            ) : (
              (activeService.fields ?? []).map((f) => (
                <span
                  key={f.id}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-800"
                >
                  <span className="font-medium">{f.label}</span>
                  <span className="font-mono text-[11px] text-gray-500">
                    ({f.key} · {f.type})
                  </span>
                  {f.required ? (
                    <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-medium text-amber-800">
                      REQ
                    </span>
                  ) : null}
                </span>
              ))
            )}
          </div>
        </section>
      ) : null}
    </main>
  );
}