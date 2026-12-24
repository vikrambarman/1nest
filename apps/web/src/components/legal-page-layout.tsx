import Link from "next/link";

export function LegalPageLayout({
  title,
  subtitle,
  lastUpdated,
  children,
}: {
  title: string;
  subtitle: string;
  lastUpdated: string;
  children: React.ReactNode;
}) {
  return (
    <main className="w-full bg-slate-50 py-12 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            href="/"
            className="text-sm font-semibold text-indigo-600 hover:underline"
          >
            ← Back to Home
          </Link>
        </div>

        <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm sm:p-10">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            1nest · A Brand of Roitra Micon Company
          </p>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
            {title}
          </h1>
          <p className="mt-2 text-sm text-gray-600 sm:text-base">{subtitle}</p>
          <p className="mt-3 text-xs font-medium text-gray-400">
            Last updated: {lastUpdated}
          </p>

          <div className="mt-8 space-y-6 border-t border-gray-100 pt-8 text-sm leading-relaxed text-gray-700 sm:text-base">
            {children}
          </div>
        </div>
      </div>
    </main>
  );
}
