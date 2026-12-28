"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

type NavItem = {
  href: string;
  label: string;
  group: "Operations" | "Finance";
};

const NAV_ITEMS: NavItem[] = [
  { href: "/", label: "Overview", group: "Operations" },
  { href: "/services", label: "Services", group: "Operations" },
  { href: "/requests", label: "Requests", group: "Operations" },
  { href: "/estimates", label: "Estimates", group: "Operations" },
  { href: "/customers", label: "Customers", group: "Operations" },
  { href: "/workers", label: "Workers", group: "Operations" },
  { href: "/jobs", label: "Jobs", group: "Operations" },
  { href: "/payments", label: "Payments", group: "Finance" },
  { href: "/collections", label: "Collections", group: "Finance" },
  { href: "/settlements", label: "Settlements", group: "Finance" },
];

type AdminProfileData = {
  name: string;
  role: string;
  city: string;
  email: string;
};

const DEFAULT_PROFILE: AdminProfileData = {
  name: "Vikram Barman",
  role: "Operations Director",
  city: "Ambikapur, IN",
  email: "ops@1nest.in",
};

function getPageMeta(pathname: string) {
  if (pathname === "/") {
    return {
      title: "Admin Overview",
      subtitle: "Hyperlocal service dispatch, estimates & financial ops",
    };
  }
  const match = NAV_ITEMS.find(
    (item) => item.href !== "/" && pathname.startsWith(item.href)
  );
  if (match) {
    return {
      title: match.label,
      subtitle: `${match.group} workspace · 1nest Admin`,
    };
  }
  return {
    title: "Operations Console",
    subtitle: "1nest.in Administration",
  };
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() ?? "/";
  const router = useRouter();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [savedNotice, setSavedNotice] = useState("");

  const [profile, setProfile] = useState<AdminProfileData>(DEFAULT_PROFILE);
  const [draftProfile, setDraftProfile] =
    useState<AdminProfileData>(DEFAULT_PROFILE);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem("admin_user");
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<AdminProfileData>;
      const merged: AdminProfileData = {
        name: parsed.name?.trim() || DEFAULT_PROFILE.name,
        role: parsed.role?.trim() || DEFAULT_PROFILE.role,
        city: parsed.city?.trim() || DEFAULT_PROFILE.city,
        email: parsed.email?.trim() || DEFAULT_PROFILE.email,
      };
      setProfile(merged);
      setDraftProfile(merged);
    } catch {
      // Ignore malformed localStorage value
    }
  }, []);

  const pageMeta = useMemo(() => getPageMeta(pathname), [pathname]);

  const initials = useMemo(() => {
    const parts = profile.name.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "AD";
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }, [profile.name]);

  if (pathname === "/login" || pathname.startsWith("/login/")) {
    return <>{children}</>;
  }

  async function handleLogout() {
    setClearing(true);
    try {
      const apiUrl = (
        process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000"
      ).replace(/\/+$/, "");
      const token =
        typeof window !== "undefined"
          ? window.localStorage.getItem("admin_token")
          : null;

      await fetch(`${apiUrl}/api/v1/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      }).catch(() => {});

      if (typeof window !== "undefined") {
        window.localStorage.removeItem("admin_token");
        window.localStorage.removeItem("admin_user");
      }

      if (typeof document !== "undefined") {
        document.cookie =
          "onenest_session=; Path=/; Max-Age=0; SameSite=Lax";
      }

      setProfile(DEFAULT_PROFILE);
      setDraftProfile(DEFAULT_PROFILE);
      setProfileOpen(false);
      router.replace("/login");
      router.refresh();
    } finally {
      setClearing(false);
    }
  }

  function handleSaveProfile(e: React.FormEvent) {
    e.preventDefault();
    const cleaned: AdminProfileData = {
      name: draftProfile.name.trim() || DEFAULT_PROFILE.name,
      role: draftProfile.role.trim() || DEFAULT_PROFILE.role,
      city: draftProfile.city.trim() || DEFAULT_PROFILE.city,
      email: draftProfile.email.trim() || DEFAULT_PROFILE.email,
    };
    setProfile(cleaned);
    setDraftProfile(cleaned);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("admin_user", JSON.stringify(cleaned));
    }
    setSavedNotice("Profile updated.");
    setTimeout(() => setSavedNotice(""), 2500);
  }

  const operationsItems = NAV_ITEMS.filter((i) => i.group === "Operations");
  const financeItems = NAV_ITEMS.filter((i) => i.group === "Finance");

  function renderNavGroup(title: string, items: NavItem[]) {
    return (
      <div className="space-y-1">
        <p className="px-3.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          {title}
        </p>
        {items.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center justify-between rounded-xl px-3.5 py-2 text-sm font-medium transition ${
                isActive
                  ? "bg-gray-900 text-white shadow-xs"
                  : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
              }`}
            >
              <span>{item.label}</span>
              {isActive ? (
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              ) : null}
            </Link>
          );
        })}
      </div>
    );
  }

  const sidebarBody = (
    <div className="flex h-full flex-col justify-between">
      <nav className="space-y-5 px-3 py-4">
        {renderNavGroup("Operations", operationsItems)}
        {renderNavGroup("Finance & Payouts", financeItems)}
      </nav>

      <div className="border-t border-gray-200 p-3">
        <button
          type="button"
          onClick={() => {
            setDraftProfile(profile);
            setProfileOpen(true);
            setMobileOpen(false);
          }}
          className="flex w-full items-center gap-3 rounded-xl border border-gray-200 bg-white p-2.5 text-left transition hover:border-gray-300 hover:bg-gray-50"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gray-900 text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-gray-900">
              {profile.name}
            </p>
            <p className="truncate text-[11px] text-gray-500">
              {profile.role} · {profile.city}
            </p>
          </div>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-gray-50/40 text-gray-900">
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-gray-200 bg-white">
        <div className="h-16 px-4 border-b border-gray-200 flex items-center justify-between gap-2">
          <Link href="/" className="flex min-w-0 items-center gap-2">
            <span className="flex h-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white px-2">
              <img
                src="/logo.png"
                alt="1nest Admin"
                className="h-7 w-auto max-w-[116px] object-contain"
              />
            </span>
            <span className="truncate text-sm font-semibold tracking-tight text-gray-900">
              Admin
            </span>
          </Link>
          <span className="shrink-0 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
            Live
          </span>
        </div>
        <div className="flex-1 overflow-y-auto">{sidebarBody}</div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-40 md:hidden flex">
          <div
            className="fixed inset-0 bg-black/30 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative z-50 w-72 bg-white border-r border-gray-200 flex flex-col">
            <div className="h-16 px-4 border-b border-gray-200 flex items-center justify-between gap-2">
              <Link
                href="/"
                onClick={() => setMobileOpen(false)}
                className="flex min-w-0 items-center gap-2"
              >
                <span className="flex h-9 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-gray-200 bg-white px-2">
                  <img
                    src="/logo.png"
                    alt="1nest Admin"
                    className="h-7 w-auto max-w-[120px] object-contain"
                  />
                </span>
                <span className="truncate text-sm font-semibold text-gray-900">
                  Admin
                </span>
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="shrink-0 rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                Close
              </button>
            </div>
            <div className="flex-1 overflow-y-auto">{sidebarBody}</div>
          </aside>
        </div>
      ) : null}

      <div className="flex-1 md:pl-64 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 border-b border-gray-200 bg-white/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="md:hidden rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              Menu
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold text-gray-900">
                {pageMeta.title}
              </h1>
              <p className="hidden sm:block truncate text-xs text-gray-500">
                {pageMeta.subtitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setDraftProfile(profile);
                setProfileOpen(true);
              }}
              className="flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-gray-50"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-md bg-gray-900 text-[10px] font-semibold text-white">
                {initials}
              </span>
              <span className="hidden sm:inline">{profile.name}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              disabled={clearing}
              className="rounded-xl border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              {clearing ? "Signing out..." : "Logout"}
            </button>
          </div>
        </header>

        <div className="flex-1">{children}</div>
      </div>

      {profileOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/35"
            onClick={() => setProfileOpen(false)}
          />
          <div className="relative z-10 w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gray-900 text-sm font-semibold text-white">
                  {initials}
                </div>
                <div>
                  <h2 className="text-base font-semibold text-gray-900">
                    Admin Profile
                  </h2>
                  <p className="text-xs text-gray-500">
                    Operations identity & hub details
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="rounded-lg border border-gray-200 px-2.5 py-1 text-xs font-medium text-gray-600 hover:bg-gray-50"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Full Name
                </label>
                <input
                  type="text"
                  value={draftProfile.name}
                  onChange={(e) =>
                    setDraftProfile((prev) => ({ ...prev, name: e.target.value }))
                  }
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    Role
                  </label>
                  <input
                    type="text"
                    value={draftProfile.role}
                    onChange={(e) =>
                      setDraftProfile((prev) => ({
                        ...prev,
                        role: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">
                    City / Hub
                  </label>
                  <input
                    type="text"
                    value={draftProfile.city}
                    onChange={(e) =>
                      setDraftProfile((prev) => ({
                        ...prev,
                        city: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-gray-700">
                  Ops Email
                </label>
                <input
                  type="email"
                  value={draftProfile.email}
                  onChange={(e) =>
                    setDraftProfile((prev) => ({
                      ...prev,
                      email: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
                />
              </div>

              {savedNotice ? (
                <p className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700">
                  {savedNotice}
                </p>
              ) : null}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileOpen(false)}
                  className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
                >
                  Close
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-gray-900 px-4 py-2 text-xs font-medium text-white hover:bg-gray-800"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
