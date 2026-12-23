import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";
import type { CustomerPaymentDetail } from "@/types/payments";
import { PaymentCheckout } from "@/components/payment-checkout";
import { CashPaymentRequest } from "@/components/cash-payment-request";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ paymentNumber: string }>;
};

export default async function PayPage({ params }: PageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { paymentNumber } = await params;

  let payment: CustomerPaymentDetail | null = null;
  let error = "";

  try {
    payment = await serverApiFetch<CustomerPaymentDetail>(
      `/api/v1/customer/payments/${encodeURIComponent(paymentNumber)}`
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Payment not found";
  }

  if (error || !payment) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error || "Payment not found"}
        </div>
      </main>
    );
  }

  if (payment.status === "SUCCESS") {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6">
          <h1 className="text-xl font-semibold text-emerald-950">
            Payment Already Completed
          </h1>

          <p className="mt-2 text-sm text-emerald-800">
            Payment reference: {payment.paymentNumber}
          </p>

          <p className="mt-1 text-sm text-emerald-800">
            Amount: ₹{payment.amount} · Method: {payment.method}
          </p>
        </div>
      </main>
    );
  }

  const isCashRequested =
    payment.method === "CASH" &&
    (payment.status === "PENDING" || payment.status === "INITIATED");

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-3xl border border-gray-200 bg-white p-8 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h1 className="text-2xl font-bold text-gray-900">Complete Payment</h1>
          <span className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-700">
            {payment.method} · {payment.status}
          </span>
        </div>

        <p className="mt-2 text-gray-600">
          Payment reference:{" "}
          <span className="font-mono font-medium text-gray-900">
            {payment.paymentNumber}
          </span>
        </p>

        <p className="mt-1 text-lg font-semibold text-gray-900">
          Amount: ₹{payment.amount}
        </p>

        {isCashRequested ? (
          <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            Cash / offline settlement request is pending admin verification. You
            can still pay online below if preferred.
          </div>
        ) : null}

        <div className="mt-6">
          <PaymentCheckout
            paymentNumber={payment.paymentNumber}
            amount={payment.amount}
            currency={payment.currency}
            gatewayOrderId={payment.gatewayOrderId}
            customerName={user.name ?? ""}
            customerPhone={user.phone}
            customerEmail={user.email ?? ""}
          />
        </div>

        <CashPaymentRequest
          paymentNumber={payment.paymentNumber}
          amount={payment.amount}
        />
      </div>
    </main>
  );
}
