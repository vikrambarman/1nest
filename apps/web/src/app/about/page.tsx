import { LegalPageLayout } from "@/components/legal-page-layout";

export const metadata = {
  title: "About Us | 1nest — Operated by Roitra Micon Company",
  description:
    "Learn about 1nest, a hyperlocal on-demand services platform in Ambikapur, Chhattisgarh, operated by Roitra Micon Company.",
};

export default function AboutPage() {
  return (
    <LegalPageLayout
      title="About 1nest"
      subtitle="Ambikapur’s trusted local service ecosystem for home care, repairs, events, and ritual packages."
      lastUpdated="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">Who We Are</h2>
        <p>
          <strong>1nest</strong> (<code>1nest.in</code>) is a hyperlocal service
          platform operated as a brand and unit of{" "}
          <strong>Roitra Micon Company</strong>. We connect households and
          businesses in Ambikapur, Chhattisgarh with verified service
          professionals, transparent digital estimates, and curated Pandit Ji
          ritual packages.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          Parent Company Ownership
        </h2>
        <p>
          All platform operations, customer support, partner coordination, and
          billing on <strong>1nest.in</strong> are legally managed and operated
          by <strong>Roitra Micon Company</strong>.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">What We Offer</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Tier 1 (Quick & Fixed Services):</strong> Transparent
            base-price services and visit-fee diagnostics.
          </li>
          <li>
            <strong>Tier 2 (Scheduled & Estimate Services):</strong> Inspection
            visits followed by itemized digital estimates approved in your
            dashboard.
          </li>
          <li>
            <strong>Tier 3 (Packages & Events):</strong> Pandit Ji poojan &
            hawan packages, weddings, catering, photography, and custom
            consultations.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">Official Contact</h2>
        <p>
          <strong>Brand:</strong> 1nest
          <br />
          <strong>Legal Entity:</strong> Roitra Micon Company
          <br />
          <strong>Location:</strong> Ambikapur, Chhattisgarh, India
          <br />
          <strong>Phone / WhatsApp:</strong> +91 70001 32020
          <br />
          <strong>Email:</strong> 1nestambikapur@gmail.com
        </p>
      </section>
    </LegalPageLayout>
  );
}
