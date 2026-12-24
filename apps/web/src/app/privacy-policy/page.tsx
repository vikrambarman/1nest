import { LegalPageLayout } from "@/components/legal-page-layout";

export const metadata = {
  title: "Privacy Policy | 1nest — Roitra Micon Company",
  description:
    "How 1nest (operated by Roitra Micon Company) collects, uses, and protects your personal information.",
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPageLayout
      title="Privacy Policy"
      subtitle="How we collect, use, store, and safeguard your information on 1nest.in."
      lastUpdated="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">1. Overview</h2>
        <p>
          This Privacy Policy explains how{" "}
          <strong>Roitra Micon Company</strong>, operating the{" "}
          <strong>1nest</strong> platform (<code>https://1nest.in</code>),
          handles your personal data when you browse our website, create an
          account, book services, or communicate with us via email or WhatsApp.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          2. Information We Collect
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            <strong>Account & Contact Data:</strong> Name, email address, phone
            number, and service address.
          </li>
          <li>
            <strong>Booking & Estimate Details:</strong> Service requests,
            preferred dates/times, notes, and approved quotes.
          </li>
          <li>
            <strong>Payment Metadata:</strong> Transaction status, receipt IDs,
            and gateway references (we do not store full card or UPI PIN
            credentials on our servers).
          </li>
          <li>
            <strong>Technical Data:</strong> Device/browser type, IP address,
            and session cookies required for secure authentication.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          3. How We Use Your Information
        </h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            To send one-time passwords (OTPs) and login alerts via Email or
            WhatsApp.
          </li>
          <li>
            To assign verified service partners and fulfill your requested
            services in Ambikapur.
          </li>
          <li>
            To generate digital estimates, invoices, and payment receipts.
          </li>
          <li>
            To provide customer support and prevent fraud or unauthorized
            access.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          4. Third-Party Services
        </h2>
        <p>
          We share limited data strictly as needed with trusted service
          providers including payment gateways, cloud hosting, email delivery
          services, and Meta WhatsApp Business Platform for transactional
          notifications and support.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          5. Data Retention & Deletion
        </h2>
        <p>
          We retain account and booking records only as long as necessary to
          provide services and comply with applicable Indian tax and legal
          obligations. To request account or data deletion, email{" "}
          <a
            href="mailto:1nestambikapur@gmail.com"
            className="font-semibold text-indigo-600 hover:underline"
          >
            1nestambikapur@gmail.com
          </a>{" "}
          from your registered email address.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">6. Contact Us</h2>
        <p>
          For privacy questions, contact{" "}
          <strong>Roitra Micon Company (1nest)</strong> at{" "}
          <strong>1nestambikapur@gmail.com</strong> or{" "}
          <strong>+91 70001 32020</strong>.
        </p>
      </section>
    </LegalPageLayout>
  );
}
