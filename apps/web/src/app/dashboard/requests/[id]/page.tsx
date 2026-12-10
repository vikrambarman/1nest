import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";
import { RequestLiveTrackingCard } from "@/components/RequestLiveTrackingCard";

export const dynamic = "force-dynamic";

type RequestPaymentSummary = {
  id: string;
  paymentNumber: string;
  purpose?: string | null;
  status?: string | null;
  amount: string | number;
};

type CustomerRequestDetail = {
  id: string;
  reference: string;
  status: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string | null;
  notes: string | null;
  formData: Record<string, unknown> | null;
  createdAt: string;
  service: {
    name: string;
    slug: string;
    tier?: string | null;
    basePrice?: string | number | null;
    visitFee?: string | number | null;
  };
  payments?: RequestPaymentSummary[];
  history: {
    id: string;
    fromStatus: string | null;
    toStatus: string;
    note: string | null;
    createdAt: string;
  }[];
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function CustomerRequestDetailPage({
  params,
}: PageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;

  let request: CustomerRequestDetail | null = null;
  let error = "";

  try {
    request = await serverApiFetch<CustomerRequestDetail>(
      `/api/v1/customer/requests/${id}`
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load request";
  }

  if (error || !request) {
    return (
      <main className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error || "Request not found"}
        </div>
      </main>
    );
  }

  const pendingBookingPayment = (request.payments ?? []).find((p) => {
    const st = String(p.status ?? "").toUpperCase();
    return st === "PENDING" || st === "INITIATED";
  });

  const payableAmount =
    pendingBookingPayment?.amount ??
    request.service.basePrice ??
    request.service.visitFee ??
    null;

  const showPayAction =
    request.status === "PAYMENT_PENDING" || Boolean(pendingBookingPayment);

  const payHref = pendingBookingPayment?.paymentNumber
    ? `/pay/${encodeURIComponent(pendingBookingPayment.paymentNumber)}`
    : "/dashboard/payments";

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Link
        href="/dashboard"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Dashboard
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_0.8fr]">
        <section className="rounded-3xl border border-gray-200 p-6">
          <h1 className="text-2xl font-bold text-gray-900">
            {request.reference}
          </h1>

          <p className="mt-2 text-lg font-medium text-gray-800">
            {request.service.name}
          </p>

          <div className="mt-4 space-y-2 text-sm text-gray-700">
            <p>
              <span className="font-medium">Status:</span> {request.status}
            </p>

            <p>
              <span className="font-medium">Created:</span>{" "}
              {new Date(request.createdAt).toLocaleString()}
            </p>

            {request.customerAddress ? (
              <p>
                <span className="font-medium">Address:</span>{" "}
                {request.customerAddress}
              </p>
            ) : null}

            {request.notes ? (
              <p>
                <span className="font-medium">Notes:</span> {request.notes}
              </p>
            ) : null}
          </div>

          {showPayAction ? (
            <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Payment Pending
              </p>
              <h2 className="mt-1 text-base font-bold text-amber-950">
                Complete Booking Payment to Start Service
              </h2>
              <p className="mt-1 text-sm text-amber-900">
                {payableAmount !== null && payableAmount !== undefined
                  ? `Amount due: ₹${Number(payableAmount).toFixed(2)}`
                  : "Complete payment to confirm your booking."}
                {pendingBookingPayment?.paymentNumber
                  ? ` · Ref: ${pendingBookingPayment.paymentNumber}`
                  : ""}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={payHref}
                  className="inline-flex rounded-xl bg-amber-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-700"
                >
                  Pay Now →
                </Link>
                <Link
                  href="/dashboard/payments"
                  className="inline-flex rounded-xl border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-amber-900 hover:bg-amber-100/60"
                >
                  My Payments
                </Link>
              </div>
            </div>
          ) : null}

          <RequestLiveTrackingCard requestId={request.id} />

          {request.formData && Object.keys(request.formData).length > 0 ? (
            <div className="mt-6">
              <h2 className="text-lg font-semibold text-gray-900">
                Submitted Details
              </h2>

              <div className="mt-3 space-y-2 text-sm text-gray-700">
                {Object.entries(request.formData).map(([key, value]) => (
                  <p key={key}>
                    <span className="font-medium">{key}:</span>{" "}
                    {String(value)}
                  </p>
                ))}
              </div>
            </div>
          ) : null}
        </section>

        <section className="rounded-3xl border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900">Timeline</h2>

          <div className="mt-4 space-y-4">
            {request.history.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-gray-100 p-4"
              >
                <p className="text-sm font-semibold text-gray-900">
                  {item.toStatus}
                </p>

                {item.note ? (
                  <p className="mt-1 text-sm text-gray-600">{item.note}</p>
                ) : null}

                <p className="mt-1 text-xs text-gray-500">
                  {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}