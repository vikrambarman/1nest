import Link from "next/link";
import { EstimateForm } from "@/components/estimate-form";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function NewEstimatePage({ params }: PageProps) {
  const { id } = await params;

  return (
    <main className="p-6">
      <Link
        href={`/requests/${id}`}
        className="text-sm font-medium text-indigo-600 hover:underline"
      >
        ← Back to Request
      </Link>

      <h1 className="mt-4 text-2xl font-semibold">Create Estimate</h1>

      <div className="mt-6">
        <EstimateForm requestId={id} />
      </div>
    </main>
  );
}