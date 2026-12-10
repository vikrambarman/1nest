import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { Category } from "@/types/catalog";
import { LandingHero } from "@/components/landing-hero";
import {
  CategoryExplorerSection,
  FaqAccordionSection,
  type LandingCategoryItem,
} from "@/components/landing-interactive-sections";
import { WhatsAppButton } from "@/components/whatsapp-button";

export const dynamic = "force-dynamic";

type PublicServiceItem = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  tier: string;
  basePrice: string | number | null;
  visitFee: string | number | null;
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

export default async function HomePage() {
  let categories: LandingCategoryItem[] = [];
  let trendingServices: PublicServiceItem[] = [];
  let apiError = false;

  try {
    const [catRes, svcRes] = await Promise.all([
      apiFetch<Category[]>("/api/v1/categories"),
      apiFetch<PublicServiceItem[]>("/api/v1/services?trending=true"),
    ]);

    categories = Array.isArray(catRes) ? catRes : [];
    trendingServices = Array.isArray(svcRes)
      ? svcRes
          .sort((a, b) => (b.trendingPriority ?? 0) - (a.trendingPriority ?? 0))
          .slice(0, 6)
      : [];
  } catch {
    apiError = true;
  }

  const totalServicesCount = categories.reduce(
    (sum, cat) => sum + (cat.services?.length ?? 0),
    0
  );

  const heroFeaturedServices =
    trendingServices.length > 0
      ? trendingServices.map((s) => ({
          id: s.id,
          slug: s.slug,
          name: s.name,
          tier: s.tier,
          basePrice: s.basePrice ?? null,
          visitFee: s.visitFee ?? null,
          seasonTag: s.seasonTag ?? null,
          categoryName: s.category.name,
          categorySlug: s.category.slug,
        }))
      : categories.flatMap((c) =>
          (c.services ?? []).slice(0, 1).map((svc) => ({
            id: svc.id,
            slug: svc.slug,
            name: svc.name,
            tier: "TIER1",
            basePrice: null,
            visitFee: null,
            seasonTag: null,
            categoryName: c.name,
            categorySlug: c.slug,
          }))
        );

  return (
    <main className="w-full">
      {/* 1. Full-Width Animated Hero Section */}
      <LandingHero
        categories={categories.map((c) => ({
          id: c.id,
          slug: c.slug,
          name: c.name,
          servicesCount: c.services?.length ?? 0,
        }))}
        totalServicesCount={totalServicesCount}
        featuredServices={heroFeaturedServices}
      />

      {/* 2. Full-Width Catalog & Structure Strip */}
      <section className="w-full border-b border-gray-200 bg-slate-50">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-100 text-sm font-extrabold text-indigo-700">
              {categories.length > 0 ? categories.length : "—"}
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Active Categories
              </h3>
              <p className="mt-0.5 text-xs text-gray-600">
                Home care, events, legal, tax & rituals
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-sm font-extrabold text-emerald-700">
              {totalServicesCount > 0 ? totalServicesCount : "—"}
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Listed Services
              </h3>
              <p className="mt-0.5 text-xs text-gray-600">
                Configured across Tier 1, Tier 2 & Tier 3
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-sm font-extrabold text-amber-800">
              ॐ
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Pandit Ji Packages
              </h3>
              <p className="mt-0.5 text-xs text-gray-600">
                Defined packages for poojan & rituals
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-100 text-sm font-extrabold text-sky-700">
              ₹
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">
                Digital Estimates
              </h3>
              <p className="mt-0.5 text-xs text-gray-600">
                Review quotes & receipts in dashboard
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Trending & Seasonal Picks */}
      {trendingServices.length > 0 ? (
        <section className="w-full bg-gradient-to-b from-amber-50/50 to-white py-16">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-amber-900">
                  Trending & Seasonal
                </span>
                <h2 className="mt-2 text-2xl font-extrabold text-gray-900 sm:text-3xl">
                  Highlighted Services
                </h2>
              </div>
              <Link
                href="/services"
                className="text-sm font-bold text-indigo-600 hover:underline"
              >
                View All Services →
              </Link>
            </div>

            <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {trendingServices.map((item) => (
                <Link
                  key={item.id}
                  href={`/services/${item.slug}`}
                  className="group flex flex-col justify-between rounded-3xl border border-amber-200/80 bg-white p-6 shadow-sm transition hover:-translate-y-1 hover:border-amber-300 hover:shadow-lg"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                        Trending
                      </span>
                      {item.seasonTag ? (
                        <span className="rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-[11px] font-semibold text-gray-700">
                          {item.seasonTag}
                        </span>
                      ) : null}
                    </div>

                    <h3 className="mt-4 text-lg font-bold text-gray-900 group-hover:text-indigo-600">
                      {item.name}
                    </h3>
                    <p className="mt-1 text-xs font-medium text-indigo-600">
                      {item.category.name}
                    </p>
                    {item.shortDescription ? (
                      <p className="mt-2.5 line-clamp-2 text-sm text-gray-600">
                        {item.shortDescription}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-6 flex items-center justify-between border-t border-gray-100 pt-4">
                    <span className="text-base font-extrabold text-gray-900">
                      {item.basePrice !== null && item.basePrice !== undefined
                        ? `₹${Number(item.basePrice).toLocaleString("en-IN")}`
                        : item.visitFee
                          ? `Visit ₹${Number(item.visitFee).toLocaleString("en-IN")}`
                          : "Custom Quote"}
                    </span>
                    <span className="text-sm font-bold text-indigo-600 transition-transform group-hover:translate-x-1">
                      Book Now →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {/* 4. Interactive Category Explorer */}
      {apiError ? (
        <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
            Unable to load categories right now. Please ensure the API server is running.
          </div>
        </section>
      ) : (
        <CategoryExplorerSection categories={categories} />
      )}

      {/* 5. Service Models (Tier 1, Tier 2, Tier 3) */}
      <section className="w-full border-y border-gray-200 bg-slate-950 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-400">
              Service Structure
            </p>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Three Booking Tiers on 1nest
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              Each service is configured as a fixed-price service, an inspection/visit-based service, or a package/consultation service.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            <div className="rounded-3xl border border-white/10 bg-white/5 p-7">
              <span className="inline-block rounded-lg bg-emerald-500/20 px-3 py-1 text-xs font-bold text-emerald-300">
                TIER 1 · FIXED / QUICK
              </span>
              <h3 className="mt-4 text-xl font-bold text-white">
                Standard & Visit-Fee Services
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Includes configured base-price services or defined visit-fee diagnostics with dynamic request fields.
              </p>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/5 p-7">
              <span className="inline-block rounded-lg bg-sky-500/20 px-3 py-1 text-xs font-bold text-sky-300">
                TIER 2 · SCHEDULED / ESTIMATE
              </span>
              <h3 className="mt-4 text-xl font-bold text-white">
                Inspection & Care Services
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                Supports scheduled work, site measurements, and itemized estimates that can be reviewed and approved in the dashboard.
              </p>
            </div>

            <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500/15 to-indigo-900/25 p-7">
              <span className="inline-block rounded-lg bg-amber-400/20 px-3 py-1 text-xs font-bold text-amber-300">
                TIER 3 · PACKAGES & EVENTS
              </span>
              <h3 className="mt-4 text-xl font-bold text-white">
                Ritual Packages & Custom Quotes
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">
                Covers fixed Pandit Ji ritual packages alongside event, catering, photography, legal, and advisory requests.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. How It Works */}
      <section id="how-it-works" className="w-full bg-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Booking Workflow
            </p>
            <h2 className="mt-1 text-2xl font-extrabold text-gray-900 sm:text-3xl">
              How 1nest Works
            </h2>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                step: "01",
                title: "Choose Category",
                desc: "Open a category or trending item to inspect available services and packages.",
              },
              {
                step: "02",
                title: "Submit Request",
                desc: "Fill out the service-specific fields, preferred date, and location details.",
              },
              {
                step: "03",
                title: "Review Estimate",
                desc: "Check any generated estimate in your dashboard and approve before proceeding.",
              },
              {
                step: "04",
                title: "Pay & Track Receipt",
                desc: "Complete payment through the checkout flow and access your receipt.",
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-3xl border border-gray-200 bg-gray-50/70 p-6"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-600 text-sm font-extrabold text-white">
                  {item.step}
                </span>
                <h3 className="mt-4 text-lg font-bold text-gray-900">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 7. Interactive FAQs */}
      <FaqAccordionSection />

      {/* 8. Full-Width Bottom CTA Banner */}
      <section className="w-full bg-gradient-to-r from-indigo-700 via-violet-700 to-purple-800 py-16 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-4 sm:px-6 lg:flex-row lg:items-center lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-extrabold sm:text-3xl">
              Ready to Submit a Service Request?
            </h2>
            <p className="mt-2 text-sm text-indigo-100 sm:text-base">
              Browse active categories online or reach out on WhatsApp for assistance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/services"
              className="rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-indigo-950 shadow-md transition hover:bg-amber-50"
            >
              Browse Services
            </Link>
            <WhatsAppButton label="Chat on WhatsApp" />
          </div>
        </div>
      </section>
    </main>
  );
}