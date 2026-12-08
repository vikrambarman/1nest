"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const NAV_ITEMS = [
  { href: "/", label: "Overview" },
  { href: "/requests", label: "Requests" },
  { href: "/estimates", label: "Estimates" },
  { href: "/customers", label: "Customers" },
  { href: "/payments", label: "Payments" },
  { href: "/workers", label: "Workers" },
  { href: "/jobs", label: "Jobs" },
  { href: "/collections", label: "Collections" },
  { href: "/settlements", label: "Settlements" },
];

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [clearing, setClearing] = useState(false);

  async function handleClearSession() {
    setClearing(true);
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";
      await fetch(`${apiUrl}/api/v1/auth/logout`, {
        method: "POST",
        credentials: "include",
      }).catch(() => { });

      if (typeof window !== "undefined") {
        window.localStorage.removeItem("admin_token");
        window.localStorage.removeItem("admin_user");
      }

      router.refresh();
    } finally {
      setClearing(false);
    }
  }

  const navContent = (
    <nav className="space-y-1 px-3 py-4">
      {NAV_ITEMS.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={() => setMobileOpen(false)}
            className={`block rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${isActive
                ? "bg-gray-900 text-white"
                : "text-gray-700 hover:bg-gray-100"
              }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="min-h-screen flex bg-white text-gray-900">
      <aside className="hidden md:flex md:w-60 md:flex-col md:fixed md:inset-y-0 border-r border-gray-200 bg-gray-50/60">
        <div className="h-16 px-5 border-b border-gray-200 flex items-center justify-between">
          <Link href="/" className="text-base font-semibold tracking-tight">
            1nest Admin
          </Link>
          <span className="rounded-md border border-gray-200 bg-white px-2 py-0.5 text-xs text-gray-600">
            Ops
          </span>
        </div>
        <div className="flex-1 overflow-y-auto">{navContent}</div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/25"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-64 bg-white border-r border-gray-200 flex flex-col">
            <div className="h-16 px-4 border-b border-gray-200 flex items-center justify-between">
              <span className="text-base font-semibold">1nest Admin</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{navContent}</div>
          </aside>
        </div>
      ) : null}

      <div className="flex-1 md:pl-60 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 border-b border-gray-200 bg-white px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              Menu
            </button>
            <span className="text-sm font-medium text-gray-600">
              Operations Console
            </span>
          </div>

          <button
            type="button"
            onClick={handleClearSession}
            disabled={clearing}
            className="rounded-xl border border-gray-200 bg-white px-3.5 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            {clearing ? "Refreshing..." : "Refresh Session"}
          </button>
        </header>

        <div className="flex-1">{children}</div>
      </div>
    </div>
  );
}