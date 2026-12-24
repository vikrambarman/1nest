import { LegalPageLayout } from "@/components/legal-page-layout";
import { WhatsAppButton } from "@/components/whatsapp-button";

export const metadata = {
  title: "Contact & Support | 1nest — Roitra Micon Company",
  description:
    "Reach 1nest support (operated by Roitra Micon Company) in Ambikapur, Chhattisgarh.",
};

export default function ContactPage() {
  return (
    <LegalPageLayout
      title="Contact & Support"
      subtitle="Need help with a booking, estimate, or payment? Reach our team in Ambikapur."
      lastUpdated="December 2026"
    >
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5">
          <h2 className="text-base font-bold text-gray-900">
            Business Details
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            <strong>Brand Name:</strong> 1nest
            <br />
            <strong>Legal Entity:</strong> Roitra Micon Company
            <br />
            <strong>Service Area:</strong> Ambikapur, Chhattisgarh, India
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-gray-50 p-5">
          <h2 className="text-base font-bold text-gray-900">
            Direct Channels
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            <strong>Email:</strong> 1nestambikapur@gmail.com
            <br />
            <strong>Phone / WhatsApp:</strong> +91 70001 32020
          </p>
          <div className="mt-4">
            <WhatsAppButton label="Chat on WhatsApp" />
          </div>
        </div>
      </div>
    </LegalPageLayout>
  );
}
