"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CategoryArtwork } from "@/components/category-artwork";

export type LandingCategoryItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  icon?: string | null;
  services: {
    id: string;
    slug: string;
    name: string;
  }[];
};

const FAQS = [
  {
    q: "How does pricing work on 1nest?",
    a: "1nest supports three clear models: Fixed-price packages (like Sofa Cleaning, AC Jet Service, and Pandit Ji Ritual Packages), Inspection-based services with a nominal visit fee (like Electrician & Plumbing), and Custom Quotation services (like Home Painting, Event Decor & Catering).",
  },
  {
    q: "Which areas in Ambikapur do you serve?",
    a: "We serve Ambikapur city and nearby residential and commercial localities. Once you submit a request with your address and preferred date, our coordination team confirms your slot promptly.",
  },
  {
    q: "Can I book a Pandit Ji package with Pooja Samagri?",
    a: "Yes. Under the Religious category, you can select fixed packages for Hawan, Bhoomi Poojan, Griha Pravesh, Vivah/Shadi, Mundan, and Satyanarayan Katha, and choose whether Pandit Ji should bring the samagri or if your family will arrange it.",
  },
  {
    q: "How do I approve an estimate or pay online?",
    a: "After an inspection or site visit, you receive an itemized digital estimate in your 1nest dashboard. You can review and approve it online and pay securely via UPI, card/gateway, or verified cash/UPI collection.",
  },
  {
    q: "What if I need urgent help or want to discuss before booking?",
    a: "You can click the WhatsApp Support button anywhere on the website to chat directly with the 1nest team before placing your booking.",
  },
];

export function CategoryExplorerSection({
  categories,
}: {
  categories: LandingCategoryItem[];
}) {
  const [query, setQuery] = useState("");
  const [showAll, setShowAll] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (cat) =>
        cat.name.toLowerCase().includes(q) ||
        (cat.description ?? "").toLowerCase().includes(q) ||
        cat.services.some((s) => s.name.toLowerCase().includes(q))
    );
  }, [categories, query]);

  const visibleCategories =
    query.trim() || showAll ? filtered : filtered.slice(0, 12);

  return (
    <section className="w-full bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Complete Local Directory
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">
              Explore All {categories.length} Service Categories
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-gray-600">
              Click any category card to view all sub-services, fixed packages, and booking options inside it.
            </p>
          </div>

          <div className="w-full md:w-80">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter categories or services..."
              className="w-full rounded-xl border border-gray-300 bg-gray-50 px-4 py-2.5 text-sm text-gray-900 placeholder-gray-500 focus:border-indigo-500 focus:bg-white focus:outline-none"
            />
          </div>
        </div>

        {visibleCategories.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-gray-200 bg-gray-50 p-8 text-center text-sm text-gray-600">
            No categories matched &ldquo;{query}&rdquo;. Try another keyword or{" "}
            <button
              type="button"
              onClick={() => setQuery("")}
              className="font-semibold text-indigo-600 hover:underline"
            >
              reset filter
            </button>
            .
          </div>
        ) : (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {visibleCategories.map((category) => (
              <div
                key={category.id}
                className="group flex flex-col justify-between rounded-3xl border border-gray-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
              >
                <div>
                  <Link href={`/services/category/${category.slug}`}>
                    <CategoryArtwork
                      slug={category.slug}
                      name={category.name}
                      iconUrl={category.icon}
                      compact
                    />
                  </Link>

                  <div className="mt-3.5 flex items-center justify-between gap-2">
                    <h3 className="text-base font-bold text-gray-900 group-hover:text-indigo-600">
                      <Link href={`/services/category/${category.slug}`}>
                        {category.name}
                      </Link>
                    </h3>
                    <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold text-gray-700">
                      {category.services.length}
                    </span>
                  </div>

                  {category.description ? (
                    <p className="mt-1.5 line-clamp-2 text-xs text-gray-600">
                      {category.description}
                    </p>
                  ) : null}

                  <div className="mt-3 space-y-1.5 border-t border-gray-100 pt-3">
                    {category.services.slice(0, 3).map((service) => (
                      <Link
                        key={service.id}
                        href={`/services/${service.slug}`}
                        className="block truncate text-xs font-medium text-indigo-600 hover:underline"
                      >
                        • {service.name}
                      </Link>
                    ))}
                  </div>
                </div>

                <div className="mt-4 pt-2">
                  <Link
                    href={`/services/category/${category.slug}`}
                    className="inline-flex items-center text-xs font-bold text-gray-900 group-hover:text-indigo-600"
                  >
                    Open {category.name} →
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}

        {!query.trim() && filtered.length > 12 ? (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="rounded-xl border border-gray-300 bg-white px-6 py-3 text-sm font-semibold text-gray-900 shadow-sm transition hover:bg-gray-50"
            >
              {showAll
                ? "Show Fewer Categories"
                : `Show All ${filtered.length} Categories`}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}

export function FaqAccordionSection() {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  return (
    <section id="faq" className="w-full bg-gray-50 py-16 sm:py-20">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">
            Have Questions?
          </p>
          <h2 className="mt-1 text-2xl font-extrabold text-gray-900 sm:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>

        <div className="mt-10 space-y-3">
          {FAQS.map((item, index) => {
            const isOpen = openIdx === index;
            return (
              <div
                key={item.q}
                className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : index)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left"
                >
                  <span className="text-sm font-bold text-gray-900 sm:text-base">
                    {item.q}
                  </span>
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-sm font-bold text-indigo-600">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                {isOpen ? (
                  <div className="border-t border-gray-100 px-6 py-4 text-sm leading-relaxed text-gray-600">
                    {item.a}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}