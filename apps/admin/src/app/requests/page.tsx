import Link from "next/link";
import { adminApiFetch } from "@/lib/api";
import type { AdminRequestListItem } from "@/types/requests";

export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  let requests: AdminRequestListItem[] = [];
  let error = "";

  try {
    requests = await adminApiFetch<AdminRequestListItem[]>(
      "/api/v1/admin/requests"
    );
  } catch (err) {
    error = err instanceof Error ? err.message : "Unable to load requests";
  }

  return (
    <main className="p-6">
      <h1 className="text-2xl font-semibold">Service Requests</h1>

      {error ? (
        <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-gray-200">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-700">
              <tr>
                <th className="px-4 py-3">Reference</th>
                <th className="px-4 py-3">Service</th>
                <th className="px-4 py-3">Customer</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created</th>
                <th className="px-4 py-3">Action</th>
              </tr>
            </thead>

            <tbody>
              {requests.map((request) => (
                <tr key={request.id} className="border-t border-gray-200">
                  <td className="px-4 py-3 font-medium">
                    {request.reference}
                  </td>
                  <td className="px-4 py-3">{request.service.name}</td>
                  <td className="px-4 py-3">{request.customerName}</td>
                  <td className="px-4 py-3">{request.customerPhone}</td>
                  <td className="px-4 py-3">{request.status}</td>
                  <td className="px-4 py-3">
                    {new Date(request.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/requests/${request.id}`}
                      className="text-indigo-600 hover:underline"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}