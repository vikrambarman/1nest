import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { CategoryArtwork } from "@/components/category-artwork";
import {
  ServicesSearchHero,
  type SearchableCategoryGroup,
  type SearchableServiceItem,
} from "@/components/services-search-hero";

export const dynamic = "force-dynamic";

function tierLabel(tier: string) {
  if (tier === "TIER1") return "Fixed / Standard";
  if (tier === "TIER2") return "Inspection & Care";
  return "Package / Consultation";
}

export default async function ServicesPage() {
  let services: SearchableServiceItem[] = [];
  let apiError = false;

  try {
    services = await apiFetch<SearchableServiceItem[]>("/api/v1/services");
  } catch {
    apiError = true;
  }

  const trendingServices = services
    .filter((s) => Boolean(s.isTrending))
    .sort((a, b) => (b.trendingPriority ?? 0) - (a.trendingPriority ?? 0))
    .slice(0, 6);

  const categoryMap = new Map<string, SearchableCategoryGroup>();
  for (const svc of services) {
    const catSlug = svc.category.slug;
    const current = categoryMap.get(catSlug);
    if (!current) {
      categoryMap.set(catSlug, {
        slug: catSlug,
        name: svc.category.name,
        icon: svc.category.icon ?? null,
        services: [svc],
        trendingCount: svc.isTrending ? 1 : 0,
        seasons: svc.seasonTag ? [svc.seasonTag] : [],
      });
    } else {
      current.services.push(svc);
      if (svc.isTrending) current.trendingCount += 1;
      if (svc.seasonTag && !current.seasons.includes(svc.seasonTag)) {
        current.seasons.push(svc.seasonTag);
      }
    }
  }

  const categories = Array.from(categoryMap.values());

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      {apiError ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          Unable to load services right now. Please ensure the API server is running.
        </div>
      ) : (
        <ServicesSearchHero services={services} categories={categories}>
          <div className="space-y-12">
            {/* Trending & Seasonal Strip */}
            {trendingServices.length > 0 ? (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-lg font-bold text-gray-900">
                      Trending & Seasonal Picks
                    </h2>
                    <p className="text-xs text-gray-500">
                      Highlighted services for weddings, festivals, and peak demand.
                    </p>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {trendingServices.map((item) => (
                    <Link
                      key={item.id}
                      href={`/services/${item.slug}`}
                      className="group flex flex-col justify-between rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 via-white to-orange-50/50 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                            Trending
                          </span>
                          {item.seasonTag ? (
                            <span className="rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-gray-700">
                              {item.seasonTag}
                            </span>
                          ) : null}
                        </div>

                        <h3 className="mt-3 text-base font-semibold text-gray-900 group-hover:text-indigo-600">
                          {item.name}
                        </h3>
                        <p className="mt-1 text-xs text-gray-500">
                          {item.category.name} · {tierLabel(item.tier)}
                        </p>
                        {item.shortDescription ? (
                          <p className="mt-2 line-clamp-2 text-xs text-gray-600">
                            {item.shortDescription}
                          </p>
                        ) : null}
                      </div>

                      <div className="mt-4 flex items-center justify-between border-t border-amber-100 pt-3 text-xs font-semibold text-gray-900">
                        <span>
                          {item.basePrice !== null && item.basePrice !== undefined
                            ? `Starting ₹${Number(item.basePrice).toLocaleString("en-IN")}`
                            : item.visitFee
                              ? `Visit ₹${Number(item.visitFee).toLocaleString("en-IN")}`
                              : "Custom Quote"}
                        </span>
                        <span className="text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                          Book Now →
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
              </section>
            ) : null}

            {/* Categories Grid (Each category shown once) */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold text-gray-900">All Categories</h2>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/services/category/${cat.slug}`}
                    className="group flex flex-col justify-between rounded-3xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                  >
                    <div>
                      <CategoryArtwork
                        slug={cat.slug}
                        name={cat.name}
                        iconUrl={cat.icon}
                      />

                      <div className="mt-4 flex items-center justify-between gap-2">
                        <h3 className="text-lg font-semibold text-gray-900 group-hover:text-indigo-600">
                          {cat.name}
                        </h3>
                        <span className="rounded-full bg-gray-100 px-2.5 py-1 text-xs font-medium text-gray-700">
                          {cat.services.length}{" "}
                          {cat.services.length === 1 ? "service" : "services"}
                        </span>
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs text-gray-600">
                        {cat.services.map((s) => s.name).join(" · ")}
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs">
                      <div className="flex items-center gap-1.5">
                        {cat.trendingCount > 0 ? (
                          <span className="rounded-md bg-amber-50 px-2 py-0.5 font-medium text-amber-800 border border-amber-200">
                            {cat.trendingCount} Trending
                          </span>
                        ) : (
                          <span className="text-gray-400">Standard Catalog</span>
                        )}
                      </div>
                      <span className="font-semibold text-indigo-600">
                        View Options →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </div>
        </ServicesSearchHero>
      )}
    </main>
  );
}