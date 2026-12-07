import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";

export const dynamic = "force-dynamic";

type ReceiptPayment = {
  id: string;
  paymentNumber: string;
  amount: string;
  status: string;
  purpose: string;
  method: string;
  paidAt: string | null;
  invoice: {
    invoiceNumber: string;
    issuedAt: string;
  } | null;
  request?: {
    reference: string;
    service: {
      name: string;
    };
  } | null;
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReceiptPage({ params }: PageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;

  const payments = await serverApiFetch<ReceiptPayment[]>(
    "/api/v1/customer/payments"
  );

  const payment = payments.find((item) => item.id === id);

  if (!payment) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          Receipt not found
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <Link
        href="/dashboard/payments"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Payments
      </Link>

      <div className="mt-6 rounded-3xl border border-gray-200 p-8">
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold">1nest</h1>
            <p className="text-sm text-gray-600">Ambikapur, Chhattisgarh</p>
          </div>

          <div className="text-right">
            <h2 className="text-xl font-semibold">Receipt</h2>
            <p>{payment.invoice?.invoiceNumber ?? payment.paymentNumber}</p>
          </div>
        </div>

        <div className="mt-8 space-y-2 text-sm">
          <p>
            <span className="font-medium">Payment No:</span>{" "}
            {payment.paymentNumber}
          </p>

          <p>
            <span className="font-medium">Service:</span>{" "}
            {payment.request?.service.name ?? "Service Payment"}
          </p>

          {payment.request?.reference ? (
            <p>
              <span className="font-medium">Request:</span>{" "}
              {payment.request.reference}
            </p>
          ) : null}

          <p>
            <span className="font-medium">Purpose:</span> {payment.purpose}
          </p>

          <p>
            <span className="font-medium">Method:</span> {payment.method}
          </p>

          <p>
            <span className="font-medium">Paid At:</span>{" "}
            {payment.paidAt
              ? new Date(payment.paidAt).toLocaleString()
              : "N/A"}
          </p>
        </div>

        <div className="mt-8 border-t border-gray-200 pt-4">
          <div className="flex justify-between text-lg font-semibold">
            <span>Total Paid</span>
            <span>₹{payment.amount}</span>
          </div>
        </div>
      </div>
    </main>
  );
}