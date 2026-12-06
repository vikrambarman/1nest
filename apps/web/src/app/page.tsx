import Link from "next/link";
import { apiFetch } from "@/lib/api";
import type { Category } from "@/types/catalog";
import { WhatsAppButton } from "@/components/whatsapp-button";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let categories: Category[] = [];
  let apiError = false;

  try {
    categories = await apiFetch<Category[]>("/api/v1/categories");
  } catch {
    apiError = true;
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <section className="rounded-3xl bg-gradient-to-r from-indigo-600 via-violet-600 to-fuchsia-600 p-10 text-white">
        <h1 className="text-3xl font-bold md:text-5xl">
          1nest — Local Services in Ambikapur
        </h1>

        <p className="mt-4 max-w-2xl text-white/90">
          Electrician, plumbing, painting, cleaning, events and more. Submit
          your requirement and 1nest team will help you.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            href="/services"
            className="rounded-xl bg-white px-6 py-3 font-semibold text-indigo-700"
          >
            Browse Services
          </Link>

          <WhatsAppButton label="Chat on WhatsApp" />
        </div>
      </section>

      <section className="mt-10">
        <h2 className="text-2xl font-semibold text-gray-900">
          Service Categories
        </h2>

        {apiError ? (
          <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
            Unable to load services. Please ensure API is running.
          </div>
        ) : (
          <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {categories.map((category) => (
              <div
                key={category.id}
                className="rounded-2xl border border-gray-200 p-6 shadow-sm"
              >
                <h3 className="text-lg font-semibold text-gray-900">
                  {category.name}
                </h3>

                {category.description ? (
                  <p className="mt-2 text-sm text-gray-600">
                    {category.description}
                  </p>
                ) : null}

                <div className="mt-4 space-y-2">
                  {category.services.slice(0, 4).map((service) => (
                    <Link
                      key={service.id}
                      href={`/services/${service.slug}`}
                      className="block text-sm font-medium text-indigo-600 hover:underline"
                    >
                      {service.name}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}