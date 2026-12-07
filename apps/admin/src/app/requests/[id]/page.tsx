import Link from "next/link";
import { adminApiFetch } from "@/lib/api";
import type { AdminRequestDetail } from "@/types/requests";
import { updateRequestStatus } from "./actions";
import type { AdminEstimate } from "@/types/estimates";

export const dynamic = "force-dynamic";

const statusOptions = [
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
];

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function RequestDetailPage({ params }: PageProps) {
  const { id } = await params;

  let request: AdminRequestDetail | null = null;
  let error = "";

  try {
    request = await adminApiFetch<AdminRequestDetail>(
      `/api/v1/admin/requests/${id}`
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load request";
  }

  let estimates: AdminEstimate[] = [];

  try {
    estimates = await adminApiFetch<AdminEstimate[]>(
      `/api/v1/admin/estimates?requestId=${id}`
    );
  } catch {
    estimates = [];
  }

  if (error || !request) {
    return (
      <main className="p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error || "Request not found"}
        </div>
      </main>
    );
  }

  return (
    <main className="p-6">
      <Link
        href="/requests"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Back to Requests
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-gray-200 p-6">
            <h1 className="text-2xl font-semibold">
              {request.reference}
            </h1>

            <div className="mt-4 space-y-2 text-sm text-gray-700">
              <p>
                <span className="font-medium">Service:</span>{" "}
                {request.service.name}
              </p>
              <p>
                <span className="font-medium">Customer:</span>{" "}
                {request.customerName}
              </p>
              <p>
                <span className="font-medium">Phone:</span>{" "}
                {request.customerPhone}
              </p>
              {request.customerEmail ? (
                <p>
                  <span className="font-medium">Email:</span>{" "}
                  {request.customerEmail}
                </p>
              ) : null}
              {request.customerAddress ? (
                <p>
                  <span className="font-medium">Address:</span>{" "}
                  {request.customerAddress}
                </p>
              ) : null}
              {request.preferredAt ? (
                <p>
                  <span className="font-medium">Preferred:</span>{" "}
                  {new Date(request.preferredAt).toLocaleString()}
                </p>
              ) : null}
              {request.notes ? (
                <p>
                  <span className="font-medium">Notes:</span> {request.notes}
                </p>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold">Form Data</h2>

            <div className="mt-4 space-y-2 text-sm">
              {request.formData &&
                Object.keys(request.formData).length > 0 ? (
                Object.entries(request.formData).map(([key, value]) => (
                  <p key={key}>
                    <span className="font-medium">{key}:</span>{" "}
                    {String(value)}
                  </p>
                ))
              ) : (
                <p className="text-gray-600">No dynamic form data.</p>
              )}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold">Update Status</h2>

            <form
              action={updateRequestStatus.bind(null, request.id)}
              className="mt-4 space-y-4"
            >
              <div>
                <label className="mb-1 block text-sm font-medium">
                  Status
                </label>
                <select
                  name="status"
                  defaultValue={request.status}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3"
                >
                  {statusOptions.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium">
                  Note
                </label>
                <textarea
                  name="note"
                  rows={3}
                  className="w-full rounded-xl border border-gray-300 px-4 py-3"
                  defaultValue={request.adminNotes ?? ""}
                />
              </div>

              <button
                type="submit"
                className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
              >
                Save Status
              </button>
            </form>
          </section>

          <section className="rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold">Status History</h2>

            <div className="mt-4 space-y-3">
              {request.history.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-gray-100 p-4 text-sm"
                >
                  <p className="font-medium">
                    {item.fromStatus ? `${item.fromStatus} → ` : ""}
                    {item.toStatus}
                  </p>
                  {item.note ? (
                    <p className="mt-1 text-gray-600">{item.note}</p>
                  ) : null}
                  <p className="mt-1 text-xs text-gray-500">
                    {new Date(item.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold">Estimates</h2>

              <Link
                href={`/requests/${request.id}/estimates/new`}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Create Estimate
              </Link>
            </div>

            {estimates.length === 0 ? (
              <p className="mt-4 text-sm text-gray-600">No estimates created yet.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {estimates.map((estimate) => (
                  <Link
                    key={estimate.id}
                    href={`/estimates/${estimate.id}`}
                    className="block rounded-xl border border-gray-100 p-4 hover:bg-gray-50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{estimate.estimateNumber}</span>
                      <span className="text-sm text-gray-600">{estimate.status}</span>
                    </div>

                    <p className="mt-1 text-sm text-gray-600">
                      Total: ₹{estimate.totalAmount}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}