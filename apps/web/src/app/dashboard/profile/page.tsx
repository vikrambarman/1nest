import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";
import { ProfileForm } from "@/components/profile-form";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?next=/dashboard/profile");
  }

  let requestCount = 0;
  let estimateCount = 0;
  let paymentCount = 0;

  try {
    const [reqs, ests, pays] = await Promise.all([
      serverApiFetch<unknown[]>("/api/v1/customer/requests"),
      serverApiFetch<unknown[]>("/api/v1/customer/estimates"),
      serverApiFetch<unknown[]>("/api/v1/customer/payments"),
    ]);
    requestCount = Array.isArray(reqs) ? reqs.length : 0;
    estimateCount = Array.isArray(ests) ? ests.length : 0;
    paymentCount = Array.isArray(pays) ? pays.length : 0;
  } catch {
    // Graceful fallback if counts fail to load
  }

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <Link
            href="/dashboard"
            className="text-sm font-medium text-indigo-600 hover:underline"
          >
            ← Back to Dashboard
          </Link>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">My Profile</h1>
          <p className="mt-1 text-sm text-gray-600">
            Manage your contact details and view your account activity.
          </p>
        </div>
      </div>

      {/* Live Account Activity Summary */}
      <div className="grid grid-cols-3 gap-4">
        <Link
          href="/dashboard"
          className="rounded-2xl border border-gray-200 bg-white p-4 text-center shadow-sm transition hover:border-indigo-300"
        >
          <div className="text-2xl font-extrabold text-gray-900">
            {requestCount}
          </div>
          <div className="mt-1 text-xs font-medium text-gray-600">
            Service Requests
          </div>
        </Link>

        <Link
          href="/dashboard/estimates"
          className="rounded-2xl border border-gray-200 bg-white p-4 text-center shadow-sm transition hover:border-indigo-300"
        >
          <div className="text-2xl font-extrabold text-gray-900">
            {estimateCount}
          </div>
          <div className="mt-1 text-xs font-medium text-gray-600">
            Estimates
          </div>
        </Link>

        <Link
          href="/dashboard/payments"
          className="rounded-2xl border border-gray-200 bg-white p-4 text-center shadow-sm transition hover:border-indigo-300"
        >
          <div className="text-2xl font-extrabold text-gray-900">
            {paymentCount}
          </div>
          <div className="mt-1 text-xs font-medium text-gray-600">
            Payments
          </div>
        </Link>
      </div>

      <ProfileForm user={user} />
    </main>
  );
}