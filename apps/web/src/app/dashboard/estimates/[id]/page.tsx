import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";
import {
  approveEstimateAction,
  rejectEstimateAction,
} from "@/app/dashboard/estimates/actions";

export const dynamic = "force-dynamic";

type CustomerEstimateDetail = {
  id: string;
  estimateNumber: string;
  status: string;
  subtotal: string;
  discountAmount: string;
  taxRate: string;
  taxAmount: string;
  totalAmount: string;
  customerNote: string | null;
  rejectionReason: string | null;
  validUntil: string | null;
  items: {
    id: string;
    name: string;
    description: string | null;
    type: string;
    quantity: string;
    unitPrice: string;
    amount: string;
  }[];
  request: {
    reference: string;
    service: {
      name: string;
    };
  };
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function CustomerEstimateDetailPage({
  params,
}: PageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;

  let estimate: CustomerEstimateDetail | null = null;
  let error = "";

  try {
    estimate = await serverApiFetch<CustomerEstimateDetail>(
      `/api/v1/customer/estimates/${id}`
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load estimate";
  }

  if (error || !estimate) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error || "Estimate not found"}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Link
        href="/dashboard/estimates"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Estimates
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-3xl border border-gray-200 p-6">
          <div className="flex items-center justify-between">
            <h1 className="text-2xl font-bold text-gray-900">
              {estimate.estimateNumber}
            </h1>

            <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-medium text-gray-700">
              {estimate.status}
            </span>
          </div>

          <p className="mt-2 text-gray-700">
            Service: {estimate.request.service.name}
          </p>

          <p className="text-sm text-gray-600">
            Request: {estimate.request.reference}
          </p>

          <div className="mt-6 overflow-x-auto rounded-2xl border border-gray-100">
            <table className="w-full text-left text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3">Item</th>
                  <th className="px-4 py-3">Type</th>
                  <th className="px-4 py-3">Qty</th>
                  <th className="px-4 py-3">Price</th>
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
          {estimate.status === "SENT" ? (
            <div className="rounded-3xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Estimate Decision
              </h2>

              <p className="mt-2 text-sm text-gray-600">
                Approve if you want to proceed with this estimate.
              </p>

              <form
                action={approveEstimateAction.bind(null, estimate.id)}
                className="mt-4"
              >
                <button
                  type="submit"
                  className="w-full rounded-xl bg-green-600 px-5 py-3 font-semibold text-white hover:bg-green-700"
                >
                  Approve Estimate
                </button>
              </form>

              <form
                action={rejectEstimateAction.bind(null, estimate.id)}
                className="mt-4 space-y-3"
              >
                <textarea
                  name="reason"
                  rows={3}
                  placeholder="Reason for rejection (optional)"
                  className="w-full rounded-xl border border-gray-300 px-4 py-3"
                />

                <button
                  type="submit"
                  className="w-full rounded-xl border border-red-300 px-5 py-3 font-semibold text-red-600 hover:bg-red-50"
                >
                  Reject Estimate
                </button>
              </form>
            </div>
          ) : null}

          {estimate.rejectionReason ? (
            <div className="rounded-3xl border border-red-200 bg-red-50 p-6">
              <h2 className="font-semibold text-red-900">Rejection Reason</h2>
              <p className="mt-2 text-sm text-red-700">
                {estimate.rejectionReason}
              </p>
            </div>
          ) : null}

          {estimate.customerNote ? (
            <div className="rounded-3xl border border-gray-200 p-6">
              <h2 className="text-lg font-semibold text-gray-900">Note</h2>
              <p className="mt-2 text-sm text-gray-700">
                {estimate.customerNote}
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}