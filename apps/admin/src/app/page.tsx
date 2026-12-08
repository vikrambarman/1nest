// apps/admin/src/app/page.tsx
import Link from "next/link";

const MODULES = [
  {
    href: "/requests",
    title: "Service Requests",
    desc: "Inspect incoming customer requests and open request details.",
    cta: "Open Requests",
  },
  {
    href: "/estimates",
    title: "Estimates",
    desc: "View estimates, track approval status, and open estimate details.",
    cta: "Open Estimates",
  },
  {
    href: "/payments",
    title: "Payments",
    desc: "Review gateway, manual CASH/UPI payments, and refunds.",
    cta: "Open Payments",
  },
  {
    href: "/workers",
    title: "Workers",
    desc: "Create field workers and manage worker directory.",
    cta: "Open Workers",
  },
  {
    href: "/jobs",
    title: "Jobs & Assignment",
    desc: "Create jobs from requests and assign workers.",
    cta: "Open Jobs",
  },
  {
    href: "/collections",
    title: "Worker Collections",
    desc: "Monitor date and worker wise cash/UPI collections.",
    cta: "Open Collections",
  },
  {
    href: "/settlements",
    title: "Daily Settlements",
    desc: "Check submitted daily settlements by date.",
    cta: "Open Settlements",
  },
];

export default function AdminHomePage() {
  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Admin Overview</h1>
      <p className="mt-1 text-sm text-gray-600">
        Manage requests, estimates, payments, workers, jobs, and settlements.
      </p>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((mod) => (
          <div
            key={mod.href}
            className="rounded-xl border border-gray-200 p-5 flex flex-col justify-between"
          >
            <div>
              <h2 className="text-base font-semibold text-gray-900">
                {mod.title}
              </h2>
              <p className="mt-1.5 text-sm text-gray-600">{mod.desc}</p>
            </div>
            <div className="mt-4">
              <Link
                href={mod.href}
                className="text-sm font-medium text-indigo-600 hover:underline"
              >
                {mod.cta}
              </Link>
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}