import { adminApiFetch } from "@/lib/api";

export const dynamic = "force-dynamic";

type AdminPayment = {
  id: string;
  paymentNumber: string;
  purpose: string;
  method: string;
  status: string;
  amount: string;
  createdAt: string;
  request?: {
    reference: string;
  } | null;
  user?: {
    name: string | null;
    phone: string;
  } | null;
};

export default async function AdminPaymentsPage() {
  let payments: AdminPayment[] = [];
  let error = "";

  try {
    const res = await adminApiFetch<AdminPayment[]>("/api/v1/admin/payments");
    payments = Array.isArray(res) ? res : [];
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load payments";
  }

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Payments</h1>

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : payments.length === 0 ? (
        <div className="mt-6 rounded-xl border border-gray-200 p-6 text-sm text-gray-600">
          No payments recorded yet.
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-3">Payment No</th>
                <th className="px-4 py-3">Request</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Purpose</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>

            <tbody>
              {payments.map((payment) => (
                <tr key={payment.id} className="border-t border-gray-200">
                  <td className="px-4 py-3 font-medium">
                    {payment.paymentNumber}
                  </td>
                  <td className="px-4 py-3">
                    {payment.request?.reference ?? "-"}
                  </td>
                  <td className="px-4 py-3">
                    {payment.user?.name ?? payment.user?.phone ?? "-"}
                  </td>
                  <td className="px-4 py-3">{payment.purpose}</td>
                  <td className="px-4 py-3">{payment.method}</td>
                  <td className="px-4 py-3">₹{payment.amount}</td>
                  <td className="px-4 py-3">{payment.status}</td>
                  <td className="px-4 py-3">
                    {new Date(payment.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}