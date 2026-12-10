"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CategoryArtwork } from "@/components/category-artwork";

export type SearchableServiceItem = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  description?: string | null;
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

export type SearchableCategoryGroup = {
  slug: string;
  name: string;
  icon?: string | null;
  services: SearchableServiceItem[];
  trendingCount: number;
  seasons: string[];
};

function tierBadgeLabel(tier: string) {
  if (tier === "TIER1") return "TIER 1 · FIXED / QUICK";
  if (tier === "TIER2") return "TIER 2 · INSPECTION / CARE";
  return "TIER 3 · PACKAGE / QUOTE";
}

function priceText(item: SearchableServiceItem) {
  if (item.basePrice !== null && item.basePrice !== undefined) {
    return `₹${Number(item.basePrice).toLocaleString("en-IN")}`;
  }
  if (item.visitFee) {
    return `Visit ₹${Number(item.visitFee).toLocaleString("en-IN")}`;
  }
  return "Custom Quote";
}

export function ServicesSearchHero({
  services,
  categories,
  children,
}: {
  services: SearchableServiceItem[];
  categories: SearchableCategoryGroup[];
  children: React.ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [selectedTier, setSelectedTier] = useState<string>("ALL");

  const normalizedQuery = query.trim().toLowerCase();
  const isFiltering =
    normalizedQuery.length > 0 || selectedTier !== "ALL";

  const matchedServices = useMemo(() => {
    if (!isFiltering) return [];
    return services.filter((svc) => {
      const tierMatches =
        selectedTier === "ALL" || svc.tier === selectedTier;
      if (!tierMatches) return false;
      if (!normalizedQuery) return true;

      return (
        svc.name.toLowerCase().includes(normalizedQuery) ||
        (svc.shortDescription ?? "").toLowerCase().includes(normalizedQuery) ||
        (svc.description ?? "").toLowerCase().includes(normalizedQuery) ||
        svc.category.name.toLowerCase().includes(normalizedQuery) ||
        svc.category.slug.toLowerCase().includes(normalizedQuery) ||
        (svc.seasonTag ?? "").toLowerCase().includes(normalizedQuery)
      );
    });
  }, [services, normalizedQuery, selectedTier, isFiltering]);

  const matchedCategories = useMemo(() => {
    if (!normalizedQuery) return [];
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(normalizedQuery) ||
        cat.slug.toLowerCase().includes(normalizedQuery) ||
        cat.services.some((s) => s.name.toLowerCase().includes(normalizedQuery))
    );
  }, [categories, normalizedQuery]);

  return (
    <div className="space-y-10">
      {/* Search Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-slate-950 via-indigo-950 to-violet-950 px-6 py-10 text-white shadow-lg sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-amber-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 left-1/4 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl"
        />

        <div className="relative z-10 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="rounded-full border border-white/20 bg-white/10 px-3 py-1 text-amber-300">
              1nest Service Search
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-slate-200">
              {categories.length} Categories
            </span>
            <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-slate-200">
              {services.length} Services
            </span>
          </div>

          <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">
            Search Services, Categories & Pandit Ji Packages
          </h1>
          <p className="mt-2 text-sm text-slate-300 sm:text-base">
            Type a service name, category, or ritual (such as Cleaning, Plumbing, AC, Hawan, or Vivah) to filter live catalog results.
          </p>

          {/* Search Input + Tier Filter */}
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by service or category name..."
                className="w-full rounded-2xl bg-white px-4 py-3.5 pr-10 text-sm font-medium text-gray-900 placeholder-gray-500 shadow-sm focus:outline-none focus:ring-2 focus:ring-amber-400"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg px-2 py-1 text-xs font-bold text-gray-500 hover:bg-gray-100 hover:text-gray-900"
                >
                  ✕
                </button>
              ) : null}
            </div>

            <select
              value={selectedTier}
              onChange={(e) => setSelectedTier(e.target.value)}
              aria-label="Filter by tier"
              className="rounded-2xl border border-white/20 bg-white/10 px-4 py-3.5 text-sm font-semibold text-white backdrop-blur-md focus:outline-none"
            >
              <option value="ALL" className="text-gray-900">
                All Tiers
              </option>
              <option value="TIER1" className="text-gray-900">
                Tier 1 · Fixed / Quick
              </option>
              <option value="TIER2" className="text-gray-900">
                Tier 2 · Inspection / Care
              </option>
              <option value="TIER3" className="text-gray-900">
                Tier 3 · Package / Quote
              </option>
            </select>
          </div>
        </div>
      </section>

      {/* Live Filtered Search Results */}
      {isFiltering ? (
        <section className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 pb-4">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Matching Services ({matchedServices.length})
              </h2>
              <p className="text-xs text-gray-500">
                {normalizedQuery
                  ? `Showing live matches for "${query.trim()}"`
                  : `Filtered by ${selectedTier}`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setSelectedTier("ALL");
              }}
              className="rounded-xl border border-gray-200 bg-white px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
            >
              Reset Search
            </button>
          </div>

          {/* Matching Categories */}
          {matchedCategories.length > 0 ? (
            <div className="space-y-3">
              <h3 className="text-sm font-bold uppercase tracking-wider text-indigo-600">
                Matching Categories ({matchedCategories.length})
              </h3>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {matchedCategories.map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/services/category/${cat.slug}`}
                    className="group flex items-center gap-4 rounded-2xl border border-gray-200 bg-white p-3.5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
                  >
                    <div className="w-36 shrink-0">
                      <CategoryArtwork
                        slug={cat.slug}
                        name={cat.name}
                        iconUrl={cat.icon}
                        compact
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-gray-900 group-hover:text-indigo-600">
                        {cat.name}
                      </div>
                      <div className="mt-1 text-xs text-gray-500">
                        {cat.services.length}{" "}
                        {cat.services.length === 1 ? "service" : "services"}
                      </div>
                      <div className="mt-2 text-xs font-semibold text-indigo-600">
                        Open Category →
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {/* Matching Services */}
          {matchedServices.length === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-gray-50 p-8 text-center text-sm text-gray-600">
              No matching services found. Try another keyword or reset filters.
            </div>
          ) : (
            <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {matchedServices.map((svc) => (
                <Link
                  key={svc.id}
                  href={`/services/${svc.slug}`}
                  className="group flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="rounded-md bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-700">
                        {svc.category.name}
                      </span>
                      <span className="text-[11px] font-medium text-gray-500">
                        {tierBadgeLabel(svc.tier)}
                      </span>
                    </div>

                    <h3 className="mt-3 text-lg font-bold text-gray-900 group-hover:text-indigo-600">
                      {svc.name}
                    </h3>

                    {svc.shortDescription ? (
                      <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-gray-600">
                        {svc.shortDescription}
                      </p>
                    ) : null}
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-gray-100 pt-3.5 text-xs font-bold">
                    <span className="text-sm text-gray-900">
                      {priceText(svc)}
                    </span>
                    <span className="text-indigo-600 group-hover:translate-x-0.5 transition-transform">
                      Book Service →
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      ) : (
        children
      )}
    </div>
  );
}