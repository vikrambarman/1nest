"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export type HeaderUser = {
  id: string;
  name?: string | null;
  phone?: string | null;
} | null;

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/services", label: "All Services" },
  { href: "/services/category/religious", label: "Pandit Ji Packages" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#faq", label: "FAQs" },
];

export function SiteHeaderNav({ user }: { user: HeaderUser }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 w-full border-b border-slate-200/80 bg-white/95 shadow-[0_1px_2px_rgba(15,23,42,0.04)] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex shrink-0 items-center gap-3">
          <Link
  href="/"
  aria-label="1nest Home"
  className="group flex shrink-0 items-center gap-2.5 rounded-xl py-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
>
  <span className="flex h-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200/90 bg-white px-3 shadow-xs transition group-hover:border-indigo-200 sm:h-12">
    <img
      src="/logo.png"
      alt="1nest"
      className="h-9 w-auto max-w-[175px] object-contain sm:h-10 sm:max-w-[210px]"
    />
  </span>
  <span className="hidden rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-widest text-indigo-700 sm:inline-block">
    Ambikapur
  </span>
</Link>


          <span className="hidden shrink-0 items-center gap-1.5 rounded-full border border-emerald-200/90 bg-emerald-50/90 px-2.5 py-1 text-[11px] font-medium text-emerald-800 xl:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Service Active
          </span>
        </div>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary Navigation"
          className="hidden items-center gap-1 lg:flex xl:gap-2"
        >
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`whitespace-nowrap rounded-lg px-3 py-2 text-sm transition ${
                  active
                    ? "bg-indigo-50/80 font-semibold text-indigo-700"
                    : "font-medium text-slate-700 hover:bg-slate-100/80 hover:text-slate-950"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden shrink-0 items-center gap-2 md:flex">
          {user ? (
            <>
              <Link
                href="/dashboard/profile"
                className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Profile
              </Link>
              <Link
                href="/dashboard/estimates"
                className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                Estimates
              </Link>
              <Link
                href="/dashboard"
                className="whitespace-nowrap rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/dashboard"
                className="whitespace-nowrap rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50"
              >
                My Bookings
              </Link>
              <Link
                href="/login"
                className="whitespace-nowrap rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
              >
                Login / Sign Up
              </Link>
            </>
          )}
        </div>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle Menu"
          aria-expanded={mobileOpen}
          className="inline-flex shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white p-2 text-slate-700 transition hover:bg-slate-100 md:hidden"
        >
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            {mobileOpen ? (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M6 18L18 6M6 6l12 12"
              />
            ) : (
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M4 6h16M4 12h16M4 18h16"
              />
            )}
          </svg>
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen ? (
        <div className="border-t border-slate-200 bg-white px-4 py-4 shadow-lg md:hidden">
          <nav className="flex flex-col space-y-1">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={`rounded-xl px-3 py-2 text-sm transition ${
                    active
                      ? "bg-indigo-50 font-semibold text-indigo-700"
                      : "font-medium text-slate-800 hover:bg-slate-100 hover:text-indigo-700"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="mt-4 border-t border-slate-100 pt-4">
            {user ? (
              <div className="grid grid-cols-3 gap-2">
                <Link
                  href="/dashboard/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-200 py-2.5 text-center text-xs font-semibold text-slate-800"
                >
                  Profile
                </Link>
                <Link
                  href="/dashboard/payments"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-200 py-2.5 text-center text-xs font-semibold text-slate-800"
                >
                  Payments
                </Link>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-indigo-600 py-2.5 text-center text-xs font-semibold text-white"
                >
                  Dashboard
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-slate-200 py-2.5 text-center text-xs font-semibold text-slate-800"
                >
                  My Bookings
                </Link>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl bg-indigo-600 py-2.5 text-center text-xs font-semibold text-white"
                >
                  Login / Sign Up
                </Link>
              </div>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}
