"use server";

import { revalidatePath } from "next/cache";
import { serverApiMutation } from "@/lib/server-action-api";

export async function approveEstimateAction(estimateId: string) {
  await serverApiMutation(
    `/api/v1/customer/estimates/${estimateId}/approve`,
    "POST"
  );

  revalidatePath("/dashboard/estimates");
  revalidatePath(`/dashboard/estimates/${estimateId}`);
}

export async function rejectEstimateAction(
  estimateId: string,
  formData: FormData
) {
  const reason = String(formData.get("reason") ?? "");

  await serverApiMutation(
    `/api/v1/customer/estimates/${estimateId}/reject`,
    "POST",
    { reason }
  );

  revalidatePath("/dashboard/estimates");
  revalidatePath(`/dashboard/estimates/${estimateId}`);
}