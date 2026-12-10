import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { CategoryArtwork } from "@/components/category-artwork";

export const dynamic = "force-dynamic";

type CategoryServiceItem = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  description: string | null;
  tier: string;
  basePrice: string | number | null;
  visitFee: string | number | null;
  gstEnabled: boolean;
  gstRate: string | number | null;
  isTrending?: boolean;
  trendingPriority?: number;
  seasonTag?: string | null;
  category: {
    id: string;
    slug: string;
    name: string;
    icon?: string | null;
  };
};

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function CategoryServicesPage({ params }: PageProps) {
  const { slug } = await params;

  let services: CategoryServiceItem[] = [];
  try {
    services = await apiFetch<CategoryServiceItem[]>(
      `/api/v1/services?category=${encodeURIComponent(slug)}`
    );
  } catch {
    notFound();
  }

  if (!services || services.length === 0) {
    notFound();
  }

  const category = services[0].category;

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 space-y-8">
      <div>
        <Link
          href="/services"
          className="text-sm font-medium text-indigo-600 hover:underline"
        >
          ← All Categories
        </Link>

        <div className="mt-4 grid gap-6 rounded-3xl border border-gray-200 bg-white p-6 shadow-sm md:grid-cols-[280px_1fr] md:items-center">
          <CategoryArtwork
            slug={category.slug}
            name={category.name}
            iconUrl={category.icon}
          />
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Category Services
            </p>
            <h1 className="mt-1 text-3xl font-bold text-gray-900">
              {category.name}
            </h1>
            <p className="mt-2 text-sm text-gray-600">
              {services.length} {services.length === 1 ? "service" : "services"} available under {category.name}. Select any option below to view details and book.
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {services.map((svc) => (
          <Link
            key={svc.id}
            href={`/services/${svc.slug}`}
            className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
          >
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-md bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-gray-700">
                  {svc.tier === "TIER1"
                    ? "TIER 1 · FIXED / QUICK"
                    : svc.tier === "TIER2"
                      ? "TIER 2 · SCHEDULED / CARE"
                      : "TIER 3 · PACKAGE / EVENT"}
                </span>

                {svc.isTrending ? (
                  <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                    Trending{svc.seasonTag ? ` · ${svc.seasonTag}` : ""}
                  </span>
                ) : null}
              </div>

              <h2 className="mt-3 text-xl font-semibold text-gray-900 group-hover:text-indigo-600">
                {svc.name}
              </h2>

              {svc.shortDescription ? (
                <p className="mt-2 text-sm text-gray-600">
                  {svc.shortDescription}
                </p>
              ) : null}
            </div>

            <div className="mt-6 border-t border-gray-100 pt-4">
              <div className="flex items-baseline justify-between">
                <div>
                  <span className="text-base font-bold text-gray-900">
                    {svc.basePrice !== null && svc.basePrice !== undefined
                      ? `₹${Number(svc.basePrice).toLocaleString("en-IN")}`
                      : svc.visitFee
                        ? `Visit ₹${Number(svc.visitFee).toLocaleString("en-IN")}`
                        : "Custom Estimate"}
                  </span>
                  {svc.gstEnabled ? (
                    <span className="ml-1.5 text-xs text-gray-500">
                      + {Number(svc.gstRate ?? 18)}% GST
                    </span>
                  ) : null}
                </div>
                <span className="text-sm font-semibold text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                  Select →
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}