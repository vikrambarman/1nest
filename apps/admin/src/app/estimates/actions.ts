"use server";

import { revalidatePath } from "next/cache";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000";

async function adminApiMutation(
  path: string,
  method: "POST" | "PATCH",
  body?: unknown
) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    cache: "no-store",
    headers: {
      "Content-Type": "application/json",
      "x-admin-key": process.env.ADMIN_API_KEY ?? "",
    },
    body: body ? JSON.stringify(body) : undefined,
  });

  const json = await response.json();

  if (!json.success) {
    throw new Error(json.error?.message ?? "Request failed");
  }

  return json.data;
}

export async function createEstimateAction(payload: unknown): Promise<{
  success: boolean;
  error?: string;
  id?: string;
}> {
  try {
    const data = await adminApiMutation(
      "/api/v1/admin/estimates",
      "POST",
      payload
    );

    revalidatePath("/requests");

    return {
      success: true,
      id: data.id,
    };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unable to create estimate",
    };
  }
}

export async function sendEstimateAction(estimateId: string) {
  await adminApiMutation(
    `/api/v1/admin/estimates/${estimateId}/send`,
    "POST"
  );

  revalidatePath(`/estimates/${estimateId}`);
  revalidatePath("/estimates");
}

export async function cancelEstimateAction(estimateId: string) {
  await adminApiMutation(
    `/api/v1/admin/estimates/${estimateId}/cancel`,
    "POST"
  );

  revalidatePath(`/estimates/${estimateId}`);
  revalidatePath("/estimates");
}