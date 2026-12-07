import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";
import { PayNowButton } from "@/components/pay-now-button";

export const dynamic = "force-dynamic";

type CustomerEstimate = {
  id: string;
  estimateNumber: string;
  status: string;
  totalAmount: string;
  createdAt: string;
  request: {
    reference: string;
    service: {
      name: string;
    };
  };
};

export default async function CustomerEstimatesPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  let estimates: CustomerEstimate[] = [];
  let error = "";

  try {
    estimates = await serverApiFetch<CustomerEstimate[]>(
      "/api/v1/customer/estimates"
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load estimates";
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900">My Estimates</h1>

      {error ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : estimates.length === 0 ? (
        <div className="mt-6 rounded-xl border border-gray-200 p-6 text-gray-600">
          No estimates found.
        </div>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {estimates.map((estimate) => (
            <div
              key={estimate.id}
              className="rounded-2xl border border-gray-200 p-5 hover:shadow-md"
            >
              <Link
                href={`/dashboard/estimates/${estimate.id}`}
                className="block"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-indigo-600">
                    {estimate.estimateNumber}
                  </span>

                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700">
                    {estimate.status}
                  </span>
                </div>

                <h2 className="mt-3 text-lg font-semibold text-gray-900">
                  {estimate.request.service.name}
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                  Request: {estimate.request.reference}
                </p>

                <p className="mt-2 font-semibold text-gray-900">
                  ₹{estimate.totalAmount}
                </p>
              </Link>

              {estimate.status === "APPROVED" ? (
                <PayNowButton sourceType="ESTIMATE" sourceId={estimate.id} />
              ) : null}
            </div>
          ))}
        </div>
      )}
    </main>
  );
}