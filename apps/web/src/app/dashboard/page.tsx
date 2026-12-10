import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";

export const dynamic = "force-dynamic";

type CustomerRequest = {
  id: string;
  reference: string;
  status: string;
  createdAt: string;
  service: {
    name: string;
    slug: string;
  };
};

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  let requests: CustomerRequest[] = [];
  let error = "";

  try {
    requests = await serverApiFetch<CustomerRequest[]>(
      "/api/v1/customer/requests"
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load requests";
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-200 pb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="mt-1 text-sm text-gray-600">
            Welcome, {user.name ?? user.phone}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href="/services"
            className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            New Request
          </Link>
          <Link
            href="/dashboard/estimates"
            className="rounded-xl border border-indigo-600 px-5 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
          >
            My Estimates
          </Link>
          <Link
            href="/dashboard/payments"
            className="rounded-xl border border-indigo-600 px-5 py-2.5 text-sm font-semibold text-indigo-600 transition hover:bg-indigo-50"
          >
            My Payments
          </Link>
          <Link
            href="/dashboard/profile"
            className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            Profile
          </Link>
        </div>
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-gray-900">My Requests</h2>

        {error ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        ) : requests.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-gray-200 bg-white p-6 text-sm text-gray-600">
            You have no service requests yet.{" "}
            <Link
              href="/services"
              className="font-semibold text-indigo-600 hover:underline"
            >
              Browse services
            </Link>{" "}
            to submit your first request.
          </div>
        ) : (
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {requests.map((request) => (
              <Link
                key={request.id}
                href={`/dashboard/requests/${request.id}`}
                className="rounded-2xl border border-gray-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-indigo-600">
                    {request.reference}
                  </span>

                  <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-700">
                    {request.status}
                  </span>
                </div>

                <h3 className="mt-3 text-lg font-semibold text-gray-900">
                  {request.service.name}
                </h3>

                <p className="mt-1 text-xs text-gray-500">
                  {new Date(request.createdAt).toLocaleString()}
                </p>
              </Link>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}