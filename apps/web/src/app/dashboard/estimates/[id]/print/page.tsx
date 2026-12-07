import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { serverApiFetch } from "@/lib/server-api";

export const dynamic = "force-dynamic";

type PrintEstimate = {
  estimateNumber: string;
  status: string;
  subtotal: string;
  discountAmount: string;
  taxRate: string;
  taxAmount: string;
  totalAmount: string;
  customerNote: string | null;
  validUntil: string | null;
  createdAt: string;
  items: {
    id: string;
    name: string;
    description: string | null;
    type: string;
    quantity: string;
    unitPrice: string;
    amount: string;
  }[];
  request: {
    reference: string;
    service: {
      name: string;
    };
  };
};

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function PrintEstimatePage({ params }: PageProps) {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  const { id } = await params;

  const estimate = await serverApiFetch<PrintEstimate>(
    `/api/v1/customer/estimates/${id}`
  );

  return (
    <main className="mx-auto max-w-4xl p-10">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">1nest</h1>
          <p className="text-sm text-gray-600">Ambikapur, Chhattisgarh</p>
        </div>

        <div className="text-right">
          <h2 className="text-xl font-semibold">Estimate</h2>
          <p>{estimate.estimateNumber}</p>
          <p>Status: {estimate.status}</p>
        </div>
      </div>

      <div className="mt-8">
        <p>Service: {estimate.request.service.name}</p>
        <p>Request: {estimate.request.reference}</p>
        <p>Customer: {user.name ?? user.phone}</p>
        {estimate.validUntil ? (
          <p>Valid Until: {new Date(estimate.validUntil).toLocaleDateString()}</p>
        ) : null}
      </div>

      <table className="mt-8 w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="border border-gray-300 px-3 py-2 text-left">Item</th>
            <th className="border border-gray-300 px-3 py-2 text-left">Type</th>
            <th className="border border-gray-300 px-3 py-2 text-left">Qty</th>
            <th className="border border-gray-300 px-3 py-2 text-left">Price</th>
            <th className="border border-gray-300 px-3 py-2 text-left">Amount</th>
          </tr>
        </thead>

        <tbody>
          {estimate.items.map((item) => (
            <tr key={item.id}>
              <td className="border border-gray-300 px-3 py-2">
                {item.name}
                {item.description ? (
                  <div className="text-xs text-gray-500">
                    {item.description}
                  </div>
                ) : null}
              </td>
              <td className="border border-gray-300 px-3 py-2">{item.type}</td>
              <td className="border border-gray-300 px-3 py-2">
                {item.quantity}
              </td>
              <td className="border border-gray-300 px-3 py-2">
                ₹{item.unitPrice}
              </td>
              <td className="border border-gray-300 px-3 py-2">
                ₹{item.amount}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-6 ml-auto max-w-xs space-y-2 text-sm">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>₹{estimate.subtotal}</span>
        </div>

        <div className="flex justify-between">
          <span>Discount</span>
          <span>-₹{estimate.discountAmount}</span>
        </div>

        <div className="flex justify-between">
          <span>Tax ({estimate.taxRate}%)</span>
          <span>₹{estimate.taxAmount}</span>
        </div>

        <div className="flex justify-between border-t border-gray-300 pt-2 text-base font-semibold">
          <span>Total</span>
          <span>₹{estimate.totalAmount}</span>
        </div>
      </div>

      {estimate.customerNote ? (
        <p className="mt-6 text-sm text-gray-700">{estimate.customerNote}</p>
      ) : null}

      <div className="mt-10 print:hidden">
        <button
          onClick={() => window.print()}
          className="rounded-xl bg-indigo-600 px-5 py-3 text-white"
        >
          Print
        </button>
      </div>
    </main>
  );
}