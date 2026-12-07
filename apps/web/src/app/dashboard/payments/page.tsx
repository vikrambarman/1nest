import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";
import type { CustomerPayment } from "@/types/payments";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  let payments: CustomerPayment[] = [];
  let error = "";

  try {
    payments = await serverApiFetch<CustomerPayment[]>(
      "/api/v1/customer/payments"
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load payments";
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900">My Payments</h1>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : payments.length === 0 ? (
        <div className="mt-6 rounded-xl border border-gray-200 p-6 text-gray-600">
          No payments found.
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {payments.map((payment) => (
            <div
              key={payment.id}
              className="rounded-2xl border border-gray-200 p-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-indigo-600">
                    {payment.paymentNumber}
                  </p>

                  <p className="mt-1 font-semibold text-gray-900">
                    ₹{payment.amount}
                  </p>

                  <p className="mt-1 text-sm text-gray-600">
                    {payment.request?.service.name ??
                      payment.estimate?.estimateNumber ??
                      "Payment"}
                  </p>
                </div>

                <div className="text-right">
                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                    {payment.status}
                  </span>

                  <div className="mt-3 flex justify-end gap-3">
                    {payment.status === "INITIATED" ||
                    payment.status === "PENDING" ? (
                      <Link
                        href={`/pay/${payment.paymentNumber}`}
                        className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
                      >
                        Pay Now
                      </Link>
                    ) : null}

                    {payment.status === "SUCCESS" && payment.invoice ? (
                      <Link
                        href={`/dashboard/payments/${payment.id}/receipt`}
                        className="rounded-xl border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        Receipt
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
}