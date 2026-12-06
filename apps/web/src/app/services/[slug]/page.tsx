import Link from "next/link";
import { notFound } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
import type { ServiceDetail } from "@/types/catalog";
import { RequestForm } from "@/components/request-form";
import { WhatsAppButton } from "@/components/whatsapp-button";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default async function ServiceDetailPage({ params }: PageProps) {
  const { slug } = await params;
  let service: ServiceDetail;
  try {
    service = await apiFetch<ServiceDetail>(`/api/v1/services/${slug}`);
  } catch {
    notFound();
  }

  const currentUser = await getCurrentUser();

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <Link
        href="/services"
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        All Services
      </Link>
      <div className="mt-6 grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <div className="text-sm font-medium uppercase text-indigo-600">
            {service.category.name}
          </div>
          <h1 className="mt-2 text-3xl font-bold text-gray-900">
            {service.name}
          </h1>
          {service.shortDescription ? (
            <p className="mt-3 text-lg text-gray-700">
              {service.shortDescription}
            </p>
          ) : null}
          {service.description ? (
            <p className="mt-4 whitespace-pre-line text-gray-600">
              {service.description}
            </p>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <div className="rounded-xl border border-gray-200 px-4 py-3 text-sm">
              {service.tier === "TIER1"
                ? "Fixed Service"
                : service.tier === "TIER2"
                  ? "Inspection & Estimate Based"
                  : "Consultation & Quotation Based"}
            </div>
            {service.visitFee ? (
              <div className="rounded-xl border border-gray-200 px-4 py-3 text-sm">
                Visit Fee: {service.visitFee}
              </div>
            ) : null}
          </div>
          <div className="mt-6">
            <WhatsAppButton
              message={`Hi 1nest, I need help with ${service.name}.`}
              label="Ask on WhatsApp"
            />
          </div>
        </div>

        <div className="rounded-3xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-xl font-semibold text-gray-900">
            Submit Request
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            Fill the details and our team will contact you.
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