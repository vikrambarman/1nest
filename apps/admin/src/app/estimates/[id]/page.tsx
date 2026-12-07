import Link from "next/link";
import { adminApiFetch } from "@/lib/api";
import type { AdminEstimate } from "@/types/estimates";
import {
  sendEstimateAction,
  cancelEstimateAction,
} from "@/app/estimates/actions";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EstimateDetailPage({ params }: PageProps) {
  const { id } = await params;

  let estimate: AdminEstimate | null = null;
  let error = "";

  try {
    estimate = await adminApiFetch<AdminEstimate>(
      `/api/v1/admin/estimates/${id}`
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load estimate";
  }

  if (error || !estimate) {
    return (
      <main className="p-6">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error || "Estimate not found"}
        </div>
      </main>
    );
  }

  return (
    <main className="p-6">
      <Link
        href={`/requests/${estimate.requestId}`}
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Back to Request
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-2xl border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-semibold">
              {estimate.estimateNumber}
            </h1>

            <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium">
              {estimate.status}
            </span>
          </div>

          <div className="mt-4 text-sm text-gray-700">
            <p>Request: {estimate.request?.reference}</p>
            <p>Customer: {estimate.request?.customerName}</p>
            <p>Phone: {estimate.request?.customerPhone}</p>
            <p>Service: {estimate.request?.service?.name}</p>
          </div>

          <div className="mt-6 overflow-x-auto rounded-xl border border-gray-100">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Unit Price</th>
                  <th className="px-4 py-3">Amount</th>
                </tr>
              </thead>

              <tbody>
                {estimate.items.map((item) => (
                  <tr key={item.id} className="border-t border-gray-100">
                    <td className="px-4 py-3">
                      <p className="font-medium">{item.name}</p>
                      {item.description ? (
                        <p className="text-xs text-gray-500">
                          {item.description}
                        </p>
                      ) : null}
                    </td>
                    <td className="px-4 py-3">{item.type}</td>
                    <td className="px-4 py-3">{item.quantity}</td>
                    <td className="px-4 py-3">₹{item.unitPrice}</td>
                    <td className="px-4 py-3">₹{item.amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-6 max-w-sm space-y-2 text-sm">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{estimate.subtotal}</span>
            </div>

            <div className="flex justify-between">
              <span>Discount</span>
              <span>-₹{estimate.discountAmount}</span>
            </div>

            <div className="flex justify-between">
              <span>Tax ({estimate.taxRate}%)</span>
              <span>₹{estimate.taxAmount}</span>
            </div>

            <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-semibold">
              <span>Total</span>
              <span>₹{estimate.totalAmount}</span>
            </div>
          </div>
        </section>

        <section className="space-y-6">
          <div className="rounded-2xl border border-gray-200 p-6">
            <h2 className="text-lg font-semibold">Actions</h2>

            <div className="mt-4 flex flex-wrap gap-3">
              {estimate.status === "DRAFT" ? (
                <>
                  <form action={sendEstimateAction.bind(null, estimate.id)}>
                    <button
                      type="submit"
                      className="rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
                    >
                      Send Estimate
                    </button>
                  </form>

                  <form action={cancelEstimateAction.bind(null, estimate.id)}>
                    <button
                      type="submit"
                      className="rounded-xl border border-red-300 px-5 py-3 font-semibold text-red-600 hover:bg-red-50"
                    >
                      Cancel Draft
                    </button>
                  </form>
                </>
              ) : null}

              {estimate.status === "SENT" ? (
                <form action={cancelEstimateAction.bind(null, estimate.id)}>
                  <button
                    type="submit"
                    className="rounded-xl border border-red-300 px-5 py-3 font-semibold text-red-600 hover:bg-red-50"
                  >
                    Cancel Sent Estimate
                  </button>
                </form>
              ) : null}
            </div>
          </div>

          {estimate.rejectionReason ? (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
              <h2 className="font-semibold text-red-900">Rejection Reason</h2>
              <p className="mt-2 text-sm text-red-700">
                {estimate.rejectionReason}
              </p>
            </div>
          ) : null}

          {estimate.customerNote ? (
            <div className="rounded-2xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold">Customer Note</h2>
              <p className="mt-2 text-sm text-gray-700">
                {estimate.customerNote}
              </p>
            </div>
          ) : null}

          {estimate.adminNote ? (
            <div className="rounded-2xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold">Internal Note</h2>
              <p className="mt-2 text-sm text-gray-700">
                {estimate.adminNote}
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}