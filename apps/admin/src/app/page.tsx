import Link from "next/link";

const MODULES = [
  {
    href: "/requests",
    title: "Service Requests",
    desc: "Inspect incoming customer requests, assign slots, and track request lifecycle.",
    cta: "Open Requests",
    tag: "Dispatch",
  },
  {
    href: "/estimates",
    title: "Estimates",
    desc: "Build itemized quotes, send to customers, and track approval status.",
    cta: "Open Estimates",
    tag: "Quotes",
  },
  {
    href: "/customers",
    title: "Customers",
    desc: "Browse registered customers, contact details, and booking history.",
    cta: "Open Customers",
    tag: "Directory",
  },
  {
    href: "/workers",
    title: "Workers",
    desc: "Create field workers, verify availability, and manage partner directory.",
    cta: "Open Workers",
    tag: "Field Team",
  },
  {
    href: "/jobs",
    title: "Jobs & Assignment",
    desc: "Create jobs from requests, assign workers, and monitor job progress.",
    cta: "Open Jobs",
    tag: "Execution",
  },
  {
    href: "/payments",
    title: "Payments",
    desc: "Review confirmed paid transactions separately from initiated, failed, and refunded.",
    cta: "Open Payments",
    tag: "Ledger",
  },
  {
    href: "/collections",
    title: "Collections",
    desc: "Monitor confirmed cash and UPI collections by method and purpose.",
    cta: "Open Collections",
    tag: "Cash & UPI",
  },
  {
    href: "/settlements",
    title: "Daily Settlements",
    desc: "Sync and approve worker-wise daily cash and UPI settlements.",
    cta: "Open Settlements",
    tag: "Reconciliation",
  },
];

export default function AdminHomePage() {
  return (
    <main className="p-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-6">
        <div>
          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            Ambikapur Operations
          </span>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-gray-900">
            Admin Overview
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Manage requests, estimates, customers, workers, jobs, collections, and daily settlements.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/requests"
            className="rounded-xl bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            New Dispatch
          </Link>
          <Link
            href="/collections"
            className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50"
          >
            View Collections
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
        {MODULES.map((mod) => (
          <div
            key={mod.href}
            className="rounded-2xl border border-gray-200 bg-white p-5 flex flex-col justify-between transition hover:border-gray-300"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-gray-900">
                  {mod.title}
                </h3>
                <span className="rounded-md bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-600">
                  {mod.tag}
                </span>
              </div>
              <p className="mt-2 text-sm text-gray-600">{mod.desc}</p>
            </div>

            <div className="mt-5 pt-3 border-t border-gray-100">
              <Link
                href={mod.href}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                {mod.cta} →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}