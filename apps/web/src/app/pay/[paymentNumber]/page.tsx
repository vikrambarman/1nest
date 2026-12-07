import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";
import type { CustomerPaymentDetail } from "@/types/payments";
import { PaymentCheckout } from "@/components/payment-checkout";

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
      `/api/v1/customer/payments/${paymentNumber}`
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
        <div className="rounded-2xl border border-green-200 bg-green-50 p-6">
          <h1 className="text-xl font-semibold text-green-900">
            Payment Already Completed
          </h1>

          <p className="mt-2 text-sm text-green-800">
            Payment reference: {payment.paymentNumber}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <div className="rounded-3xl border border-gray-200 p-8">
        <h1 className="text-2xl font-bold text-gray-900">Complete Payment</h1>

        <p className="mt-2 text-gray-600">
          Payment reference: {payment.paymentNumber}
        </p>

        <p className="mt-1 text-lg font-semibold text-gray-900">
          Amount: ₹{payment.amount}
        </p>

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
      </div>
    </main>
  );
}