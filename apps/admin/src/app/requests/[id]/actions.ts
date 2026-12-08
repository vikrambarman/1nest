"use server";

import { revalidatePath } from "next/cache";

export async function updateRequestStatus(
  requestId: string,
  formData: FormData
) {
  const status = String(formData.get("status") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();

  if (!status) {
    throw new Error("Status is required");
  }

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

  const text = await response.text();
  let json: { success?: boolean; ok?: boolean; error?: { message?: string } } = {};
  if (text) {
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error(`Invalid server response (${response.status})`);
    }
  }

  const isOk = json.success ?? json.ok ?? response.ok;
  if (!response.ok || !isOk) {
    throw new Error(json.error?.message ?? "Unable to update status");
  }

  revalidatePath("/requests");
  revalidatePath(`/requests/${requestId}`);
}