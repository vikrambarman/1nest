import Link from "next/link";
import { apiFetch } from "@/lib/api";

export const dynamic = "force-dynamic";

type ServiceListItem = {
  id: string;
  slug: string;
  name: string;
  shortDescription: string | null;
  tier: string;
  visitFee: string | null;
  category: {
    slug: string;
    name: string;
  };
};

export default async function ServicesPage() {
  let services: ServiceListItem[] = [];
  let apiError = false;

  try {
    services = await apiFetch<ServiceListItem[]>("/api/v1/services");
  } catch {
    apiError = true;
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <h1 className="text-3xl font-bold text-gray-900">Services</h1>

      {apiError ? (
        <div className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          Unable to load services. Please ensure API is running.
        </div>
      ) : (
        <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => (
            <Link
              key={service.id}
              href={`/services/${service.slug}`}
              className="rounded-2xl border border-gray-200 p-6 shadow-sm transition hover:shadow-md"
            >
              <div className="text-xs font-medium uppercase text-indigo-600">
                {service.category.name}
              </div>

              <h2 className="mt-2 text-xl font-semibold text-gray-900">
                {service.name}
              </h2>

              {service.shortDescription ? (
                <p className="mt-2 text-sm text-gray-600">
                  {service.shortDescription}
                </p>
              ) : null}

              <div className="mt-4 text-sm text-gray-700">
                {service.tier === "TIER1"
                  ? "Fixed Service"
                  : service.tier === "TIER2"
                    ? "Inspection Based"
                    : "Consultation Based"}
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}