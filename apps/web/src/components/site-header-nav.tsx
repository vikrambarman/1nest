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
    <header className="sticky top-0 z-50 w-full border-b border-gray-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-700 text-base font-extrabold text-white shadow-sm">
              1n
            </span>
            <div className="flex flex-col">
              <span className="text-lg font-extrabold leading-none tracking-tight text-gray-900">
                1nest
              </span>
              <span className="text-[10px] font-semibold uppercase tracking-widest text-indigo-600">
                Ambikapur
              </span>
            </div>
          </Link>

          <span className="hidden items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800 xl:inline-flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Service Active in Ambikapur
          </span>
        </div>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-7 md:flex">
          {NAV_LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`text-sm font-medium transition ${
                  active
                    ? "font-semibold text-indigo-600"
                    : "text-gray-700 hover:text-indigo-600"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          {user ? (
            <>
              <Link
                href="/dashboard/profile"
                className="rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-50"
              >
                Profile
              </Link>
              <Link
                href="/dashboard/estimates"
                className="rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-50"
              >
                Estimates
              </Link>
              <Link
                href="/dashboard"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
              >
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/dashboard"
                className="rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:border-gray-300 hover:bg-gray-50"
              >
                My Bookings
              </Link>
              <Link
                href="/login"
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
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
          className="inline-flex items-center justify-center rounded-xl border border-gray-200 p-2 text-gray-700 hover:bg-gray-100 md:hidden"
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
        <div className="border-t border-gray-200 bg-white px-4 py-4 md:hidden">
          <nav className="flex flex-col space-y-3">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-2 py-1.5 text-sm font-medium text-gray-800 hover:bg-indigo-50 hover:text-indigo-600"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="mt-4 border-t border-gray-100 pt-4">
            {user ? (
              <div className="grid grid-cols-3 gap-2">
                <Link
                  href="/dashboard/profile"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-gray-200 py-2.5 text-center text-xs font-semibold text-gray-800"
                >
                  Profile
                </Link>
                <Link
                  href="/dashboard/payments"
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl border border-gray-200 py-2.5 text-center text-xs font-semibold text-gray-800"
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
                  className="rounded-xl border border-gray-200 py-2.5 text-center text-xs font-semibold text-gray-800"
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