"use server";

import { revalidatePath } from "next/cache";

export async function updateRequestStatus(
  requestId: string,
  formData: FormData
) {
  const status = String(formData.get("status") ?? "");
  const note = String(formData.get("note") ?? "");

  const apiUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

  const response = await fetch(
    `${apiUrl}/api/v1/admin/requests/${requestId}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-key": process.env.ADMIN_API_KEY ?? "",
      },
      body: JSON.stringify({
        status,
        note: note || undefined,
      }),
    }
  );

  const json = await response.json();

  if (!json.success) {
    throw new Error(json.error?.message ?? "Unable to update status");
  }

  revalidatePath("/requests");
  revalidatePath(`/requests/${requestId}`);
}