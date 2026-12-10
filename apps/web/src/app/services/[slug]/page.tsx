import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import type { ServiceDetail } from "@/types/catalog";
import { RequestForm } from "@/components/request-form";
import { WhatsAppButton } from "@/components/whatsapp-button";
import { CategoryArtwork } from "@/components/category-artwork";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ServiceDetailPage({ params }: PageProps) {
  const { slug } = await params;
  let service: ServiceDetail & {
    basePrice?: string | number | null;
    gstEnabled?: boolean;
    gstRate?: string | number | null;
    isTrending?: boolean;
    seasonTag?: string | null;
  };

  try {
    service = await apiFetch(`/api/v1/services/${slug}`);
  } catch {
    notFound();
  }

  const currentUser = await getCurrentUser();

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <Link
          href="/services"
          className="font-medium text-indigo-600 hover:underline"
        >
          All Categories
        </Link>
        <span className="text-gray-400">/</span>
        <Link
          href={`/services/category/${service.category.slug}`}
          className="font-medium text-indigo-600 hover:underline"
        >
          {service.category.name}
        </Link>
      </div>

      <div className="mt-6 grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-start">
        <div className="space-y-6">
          <CategoryArtwork
            slug={service.category.slug}
            name={service.category.name}
            compact
          />

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                {service.category.name}
              </span>
              {service.isTrending ? (
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                  Trending{service.seasonTag ? ` · ${service.seasonTag}` : ""}
                </span>
              ) : null}
            </div>

            <h1 className="mt-2 text-3xl font-bold tracking-tight text-gray-900">
              {service.name}
            </h1>

            {service.shortDescription ? (
              <p className="mt-3 text-base font-medium text-gray-800">
                {service.shortDescription}
              </p>
            ) : null}

            {service.description ? (
              <p className="mt-4 whitespace-pre-line text-sm leading-relaxed text-gray-600">
                {service.description}
              </p>
            ) : null}
          </div>

          {/* Pricing & Mode Cards */}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4">
              <p className="text-xs font-medium text-gray-500">Service Model</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">
                {service.tier === "TIER1"
                  ? "Fixed / Quick Service"
                  : service.tier === "TIER2"
                    ? "Inspection & Scheduled Care"
                    : "Package / Consultation & Quote"}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 bg-gray-50/70 p-4">
              <p className="text-xs font-medium text-gray-500">Pricing</p>
              <p className="mt-1 text-sm font-semibold text-gray-900">
                {service.basePrice !== null && service.basePrice !== undefined
                  ? `₹${Number(service.basePrice).toLocaleString("en-IN")}`
                  : service.visitFee
                    ? `Visit Fee ₹${Number(service.visitFee).toLocaleString("en-IN")}`
                    : "Quote on Inquiry"}
                {service.gstEnabled
                  ? ` (+${Number(service.gstRate ?? 18)}% GST)`
                  : ""}
              </p>
            </div>
          </div>

          <div className="pt-1">
            <WhatsAppButton
              message={`Hi 1nest, I need help with ${service.name} (${service.category.name}).`}
              label="Ask on WhatsApp"
            />
          </div>
        </div>

        <div className="rounded-3xl border border-gray-200 bg-white p-6 shadow-sm lg:sticky lg:top-6">
          <h2 className="text-xl font-bold text-gray-900">Submit Request</h2>
          <p className="mt-1.5 text-sm text-gray-600">
            Fill the details below and our team will contact you to confirm.
          </p>
          <div className="mt-5">
            <RequestForm
              serviceSlug={service.slug}
              fields={service.fields}
              currentUser={currentUser}
            />
          </div>
        </div>
      </div>
    </main>
  );
}