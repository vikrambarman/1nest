"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { WhatsAppButton } from "@/components/whatsapp-button";

export type HeroCategorySummary = {
  id: string;
  slug: string;
  name: string;
  servicesCount: number;
};

export type HeroFeaturedService = {
  id: string;
  slug: string;
  name: string;
  tier: string;
  basePrice: string | number | null;
  visitFee: string | number | null;
  seasonTag?: string | null;
  categoryName: string;
  categorySlug: string;
};

const HERO_BACKDROPS = [
  {
    id: "slide-0",
    imageUrl:
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=1920&q=80",
    fallbackTag: "Home & Maintenance",
  },
  {
    id: "slide-1",
    imageUrl:
      "https://images.unsplash.com/photo-1604608672516-f1b9b1d37076?auto=format&fit=crop&w=1920&q=80",
    fallbackTag: "Rituals & Packages",
  },
  {
    id: "slide-2",
    imageUrl:
      "https://images.unsplash.com/photo-1519167758481-83f550bb49b3?auto=format&fit=crop&w=1920&q=80",
    fallbackTag: "Events & Services",
  },
];

export function LandingHero({
  categories,
  totalServicesCount,
  featuredServices,
}: {
  categories: HeroCategorySummary[];
  totalServicesCount: number;
  featuredServices: HeroFeaturedService[];
}) {
  const router = useRouter();
  const [activeIndex, setActiveIndex] = useState(0);
  const [searchQuery, setSearchQuery] = useState("");

  const religiousCategory = categories.find((c) => c.slug === "religious");

  const slides = [
    {
      id: "catalog",
      badge:
        categories.length > 0
          ? `${categories.length} Live Categories · ${totalServicesCount} Services`
          : "1nest Service Catalog",
      headline: "Local Services & Packages in Ambikapur",
      subtext:
        categories.length > 0
          ? `Explore ${categories.length} active categories and ${totalServicesCount} services across home maintenance, events, and ritual packages.`
          : "Browse available local services and submit your request online.",
      imageUrl: HERO_BACKDROPS[0].imageUrl,
      tabLabel:
        categories.length > 0
          ? `${categories.length} Categories`
          : "Catalog",
    },
    {
      id: "rituals",
      badge: religiousCategory
        ? `${religiousCategory.name} (${religiousCategory.servicesCount} Packages)`
        : "Ritual & Event Services",
      headline: religiousCategory
        ? `${religiousCategory.name} & Scheduled Service Bookings`
        : "Book Services with Clear Details",
      subtext:
        "Select a service, check applicable fees or package pricing, and submit your preferred date and details directly.",
      imageUrl: HERO_BACKDROPS[1].imageUrl,
      tabLabel: religiousCategory ? religiousCategory.name : "Packages",
    },
    {
      id: "featured",
      badge:
        featuredServices.length > 0
          ? `${featuredServices.length} Highlighted Services`
          : "Direct Service Requests",
      headline: "Submit Requests & Track Estimates in One Place",
      subtext:
        "Start from any category or service page to enter requirements, review estimates, and manage bookings.",
      imageUrl: HERO_BACKDROPS[2].imageUrl,
      tabLabel: "Featured",
    },
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slides.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [slides.length]);

  const currentSlide = slides[activeIndex] ?? slides[0];

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      router.push("/services");
      return;
    }

    const matchedService = featuredServices.find(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.categoryName.toLowerCase().includes(q)
    );
    if (matchedService) {
      router.push(`/services/${matchedService.slug}`);
      return;
    }

    const matchedCategory = categories.find(
      (c) =>
        c.name.toLowerCase().includes(q) || c.slug.toLowerCase().includes(q)
    );
    if (matchedCategory) {
      router.push(`/services/category/${matchedCategory.slug}`);
      return;
    }

    router.push("/services");
  }

  return (
    <section className="relative w-full overflow-hidden bg-slate-950 text-white">
      {/* Full-Bleed Animated Background Images */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {slides.map((slide, idx) => {
          const isVisible = idx === activeIndex;
          return (
            <div
              key={slide.id}
              className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                isVisible ? "opacity-100" : "opacity-0"
              }`}
            >
              <img
                src={slide.imageUrl}
                alt=""
                className="animate-hero-zoom h-full w-full object-cover object-center"
              />
            </div>
          );
        })}

        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/90 via-slate-950/75 to-indigo-950/55" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-slate-950/35" />

        <div className="animate-pulse-glow absolute -left-24 top-16 h-80 w-80 rounded-full bg-indigo-500/25 blur-3xl" />
        <div className="animate-pulse-glow absolute bottom-10 right-10 h-96 w-96 rounded-full bg-amber-500/20 blur-3xl" />
      </div>

      {/* Content */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold tracking-wide text-amber-300 backdrop-blur-md">
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              {currentSlide.badge}
            </div>

            <h1 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight text-white sm:text-5xl lg:text-[3.35rem]">
              {currentSlide.headline}
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-200 sm:text-lg">
              {currentSlide.subtext}
            </p>

            {/* Search / Jump to Live Category or Service */}
            <form
              onSubmit={handleSearchSubmit}
              className="mt-7 flex max-w-xl flex-col gap-2 rounded-2xl border border-white/20 bg-white/10 p-2 backdrop-blur-md sm:flex-row"
            >
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search active categories or services..."
                className="w-full rounded-xl bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-500 focus:outline-none"
              />
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-500"
              >
                Find Service
              </button>
            </form>

            {/* Primary CTAs */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <Link
                href="/services"
                className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-slate-950 shadow-md transition hover:bg-amber-50"
              >
                Browse Services
              </Link>
              {religiousCategory ? (
                <Link
                  href={`/services/category/${religiousCategory.slug}`}
                  className="rounded-xl border border-amber-300/40 bg-amber-500/20 px-5 py-3 text-sm font-semibold text-amber-200 backdrop-blur-sm transition hover:bg-amber-500/30"
                >
                  {religiousCategory.name}
                </Link>
              ) : null}
              <WhatsAppButton label="WhatsApp Support" />
            </div>

            {/* Slide Switcher */}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {slides.map((slide, idx) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium transition ${
                    idx === activeIndex
                      ? "bg-white text-slate-950"
                      : "bg-white/10 text-white/80 hover:bg-white/20"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      idx === activeIndex ? "bg-indigo-600" : "bg-white/60"
                    }`}
                  />
                  {slide.tabLabel}
                </button>
              ))}
            </div>
          </div>

          {/* Right Column: Live API Catalog Snapshot */}
          <div className="hidden lg:block">
            <div className="mx-auto max-w-md space-y-4">
              <div className="animate-float-slow rounded-3xl border border-white/20 bg-white/10 p-5 backdrop-blur-md shadow-2xl">
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-400/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                    Live Catalog
                  </span>
                  <span className="text-xs font-medium text-white/70">
                    Ambikapur
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 border-b border-white/15 pb-4">
                  <div className="rounded-2xl bg-white/5 p-3">
                    <div className="text-2xl font-extrabold text-amber-300">
                      {categories.length}
                    </div>
                    <div className="text-xs text-slate-300">
                      Active Categories
                    </div>
                  </div>
                  <div className="rounded-2xl bg-white/5 p-3">
                    <div className="text-2xl font-extrabold text-white">
                      {totalServicesCount}
                    </div>
                    <div className="text-xs text-slate-300">
                      Listed Services
                    </div>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                    Featured from Catalog
                  </div>
                  {featuredServices.slice(0, 3).map((svc) => (
                    <Link
                      key={svc.id}
                      href={`/services/${svc.slug}`}
                      className="flex items-center justify-between rounded-xl bg-white/5 px-3 py-2 text-xs transition hover:bg-white/15"
                    >
                      <span className="truncate font-semibold text-white">
                        {svc.name}
                      </span>
                      <span className="ml-2 shrink-0 font-bold text-amber-300">
                        {svc.basePrice !== null && svc.basePrice !== undefined
                          ? `₹${Number(svc.basePrice).toLocaleString("en-IN")}`
                          : svc.visitFee
                            ? `Visit ₹${Number(svc.visitFee).toLocaleString("en-IN")}`
                            : "Quote"}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}