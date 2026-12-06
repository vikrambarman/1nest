import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export async function SiteHeader() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-gray-200 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-bold text-indigo-700">
          1nest
        </Link>

        <nav className="flex items-center gap-4 text-sm font-medium">
          <Link href="/services" className="text-gray-700 hover:text-indigo-600">
            Services
          </Link>

          {user ? (
            <Link
              href="/dashboard"
              className="rounded-xl bg-indigo-600 px-4 py-2 text-white hover:bg-indigo-700"
            >
              Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="rounded-xl border border-indigo-600 px-4 py-2 text-indigo-600 hover:bg-indigo-50"
            >
              Login
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}