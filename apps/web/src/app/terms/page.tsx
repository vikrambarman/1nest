import { LegalPageLayout } from "@/components/legal-page-layout";

export const metadata = {
  title: "Terms & Conditions | 1nest — Roitra Micon Company",
  description:
    "Terms of use for booking services on 1nest, operated by Roitra Micon Company.",
};

export default function TermsPage() {
  return (
    <LegalPageLayout
      title="Terms & Conditions"
      subtitle="Please read these terms carefully before using 1nest.in."
      lastUpdated="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          1. Acceptance of Terms
        </h2>
        <p>
          By accessing or booking services on <strong>1nest.in</strong>{" "}
          (operated by <strong>Roitra Micon Company</strong>), you agree to be
          bound by these Terms & Conditions and our Privacy Policy.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          2. Service Bookings & Estimates
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            Customers must provide accurate location, contact, and service
            requirement details while submitting requests.
          </li>
          <li>
            For inspection/estimate-based services, final work begins only after
            you review and approve the digital estimate in your dashboard.
          </li>
          <li>
            Service availability is subject to local partner coverage in
            Ambikapur, Chhattisgarh and surrounding areas.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          3. Payments & Receipts
        </h2>
        <p>
          All payments are processed securely through supported online payment
          gateways or authorized offline methods recorded on the platform.
          Digital receipts are made available in your account dashboard upon
          confirmation.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          4. User Responsibilities
        </h2>
        <p>
          You agree to keep your login credentials and OTPs confidential, treat
          service partners respectfully, and provide safe access to the service
          premises during scheduled visits.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          5. Governing Law
        </h2>
        <p>
          These terms are governed by the laws of India. Any disputes shall be
          subject to the jurisdiction of competent courts in Chhattisgarh.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">6. Contact</h2>
        <p>
          <strong>Roitra Micon Company (1nest)</strong> · Ambikapur,
          Chhattisgarh · <strong>1nestambikapur@gmail.com</strong> ·{" "}
          <strong>+91 70001 32020</strong>
        </p>
      </section>
    </LegalPageLayout>
  );
}
