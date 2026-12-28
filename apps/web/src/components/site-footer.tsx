import React from "react";
import Link from "next/link";
import { WhatsAppButton } from "@/components/whatsapp-button";

export function SiteFooter() {
  return (
    <footer className="w-full border-t border-slate-800 bg-slate-950 text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-5">
          {/* Column 1: Brand & Local Presence */}
          <div className="space-y-4 lg:col-span-1">
            <Link
              href="/"
              aria-label="1nest Home"
              className="inline-flex items-center rounded-xl border border-slate-700/80 bg-white px-3 py-2 shadow-xs transition hover:border-indigo-400"
            >
              <img
                src="/logo.png"
                alt="1nest"
                className="h-9 w-auto max-w-[180px] object-contain"
              />
            </Link>
            <p className="text-sm leading-relaxed text-slate-400">
              Your trusted local service ecosystem in Ambikapur, Chhattisgarh —
              connecting households and businesses with verified professionals and
              Pandit Ji ritual packages.
            </p>
            <div className="pt-1">
              <WhatsAppButton label="Chat on WhatsApp" />
            </div>
          </div>

          {/* Column 2: Popular Categories */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Popular Categories
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href="/services/category/home-cleaning"
                  className="hover:text-white"
                >
                  Home & Deep Cleaning
                </Link>
              </li>
              <li>
                <Link
                  href="/services/category/plumbing-services"
                  className="hover:text-white"
                >
                  Plumbing Services
                </Link>
              </li>
              <li>
                <Link
                  href="/services/category/electrical-services"
                  className="hover:text-white"
                >
                  Electrical Services
                </Link>
              </li>
              <li>
                <Link
                  href="/services/category/ac"
                  className="hover:text-white"
                >
                  AC Servicing & Repair
                </Link>
              </li>
              <li>
                <Link
                  href="/services/category/painting"
                  className="hover:text-white"
                >
                  Home Painting
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Events & Ritual Packages */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Weddings & Rituals
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link
                  href="/services/category/religious"
                  className="hover:text-white"
                >
                  Pandit Ji Packages (Hawan & Poojan)
                </Link>
              </li>
              <li>
                <Link
                  href="/services/category/event"
                  className="hover:text-white"
                >
                  Event, Mandap & Decoration
                </Link>
              </li>
              <li>
                <Link
                  href="/services/category/catering"
                  className="hover:text-white"
                >
                  Wedding & Bhandara Catering
                </Link>
              </li>
              <li>
                <Link
                  href="/services/category/photography"
                  className="hover:text-white"
                >
                  Wedding & Event Photography
                </Link>
              </li>
              <li>
                <Link
                  href="/services/category/beauty"
                  className="hover:text-white"
                >
                  Salon & Bridal Makeup
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 4: Quick Links & Account */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Platform & Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/services" className="hover:text-white">
                  Browse All 33 Categories
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white">
                  My Service Requests
                </Link>
              </li>
              <li>
                <Link href="/dashboard/estimates" className="hover:text-white">
                  Estimates & Approvals
                </Link>
              </li>
              <li>
                <Link href="/dashboard/payments" className="hover:text-white">
                  Payments & Receipts
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-white">
                  Customer Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 5: Legal & Company */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
              Company & Legal
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm text-slate-400">
              <li>
                <Link href="/about" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-white">
                  Contact & Support
                </Link>
              </li>
              <li>
                <Link href="/privacy-policy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-white">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link href="/refund-policy" className="hover:text-white">
                  Refund & Cancellation
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-800 pt-8 text-xs text-slate-400 sm:flex-row">
          <div className="text-center sm:text-left">
            <p>
              © {new Date().getFullYear()} 1nest Platform · Operated by{" "}
              <strong className="font-semibold text-white">
                Roitra Micon Company
              </strong>{" "}
              · Ambikapur, Chhattisgarh. All rights reserved.
            </p>
          </div>
          <p className="text-slate-500">
            Transparent Estimates · Verified Execution · Digital Receipts
          </p>
        </div>
      </div>
    </footer>
  );
}
