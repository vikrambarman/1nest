import { LegalPageLayout } from "@/components/legal-page-layout";

export const metadata = {
  title: "Refund & Cancellation Policy | 1nest — Roitra Micon Company",
  description:
    "Cancellation and refund rules for bookings made on 1nest (operated by Roitra Micon Company).",
};

export default function RefundPolicyPage() {
  return (
    <LegalPageLayout
      title="Refund & Cancellation Policy"
      subtitle="Clear rules for cancellations, rescheduling, and refunds on 1nest.in."
      lastUpdated="December 2026"
    >
      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">1. Cancellations</h2>
        <ul className="list-disc space-y-1.5 pl-5">
          <li>
            You may cancel or reschedule a booking before a service partner is
            dispatched by contacting support or using your dashboard.
          </li>
          <li>
            If a partner has already visited the site for an inspection, the
            applicable visit fee is non-refundable.
          </li>
          <li>
            For custom event, catering, or Pandit Ji ritual packages,
            cancellation terms stated in the approved estimate apply.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          2. Refund Eligibility
        </h2>
        <p>
          Refunds are approved in cases of duplicate payment, failed booking
          fulfillment, or cancellations eligible under the approved estimate.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">
          3. Refund Timeline
        </h2>
        <p>
          Approved online refunds are initiated back to the original payment
          method within <strong>5–7 business days</strong> (actual credit time
          depends on your bank or UPI provider).
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-bold text-gray-900">4. Support</h2>
        <p>
          For refund or cancellation assistance, contact{" "}
          <strong>Roitra Micon Company (1nest)</strong> at{" "}
          <strong>1nestambikapur@gmail.com</strong> or{" "}
          <strong>+91 70001 32020</strong> with your booking ID.
        </p>
      </section>
    </LegalPageLayout>
  );
}
