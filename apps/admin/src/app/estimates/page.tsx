import Link from "next/link";
import { adminApiFetch } from "@/lib/api";

export const dynamic = "force-dynamic";

type AdminEstimateItem = {
  id: string;
  estimateNumber?: string | null;
  status: string;
  totalAmount?: string | number | null;
  amount?: string | number | null;
  createdAt: string;
  request?: {
    id?: string;
    reference?: string | null;
    customerName?: string | null;
    service?: {
      name?: string | null;
    } | null;
  } | null;
};

export default async function AdminEstimatesPage() {
  let estimates: AdminEstimateItem[] = [];
  let error = "";

  try {
    estimates = await adminApiFetch<AdminEstimateItem[]>(
      "/api/v1/admin/estimates"
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load estimates";
  }

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Estimates</h1>

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3">Estimate</th>
                <th className="px-4 py-3">Request</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>

            <tbody>
              {estimates.map((estimate) => {
                const rawAmount = estimate.totalAmount ?? estimate.amount ?? 0;
                return (
                  <tr key={estimate.id} className="border-t border-gray-200">
                    <td className="px-4 py-3 font-medium">
                      {estimate.estimateNumber ?? estimate.id}
                    </td>
                    <td className="px-4 py-3">
                      {estimate.request?.reference ??
                        estimate.request?.service?.name ??
                        "-"}
                    </td>
                    <td className="px-4 py-3">
                      {estimate.request?.customerName ?? "-"}
                    </td>
                    <td className="px-4 py-3">₹{String(rawAmount)}</td>
                    <td className="px-4 py-3">{estimate.status}</td>
                    <td className="px-4 py-3">
                      {new Date(estimate.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/estimates/${estimate.id}`}
                        className="text-indigo-600 hover:underline"
                      >
                        View
                      </Link>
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