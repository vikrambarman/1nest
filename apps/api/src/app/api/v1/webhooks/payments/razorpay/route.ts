import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { handleRazorpayWebhook } from "@/modules/payments/payment.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature") ?? "";

    const result = await handleRazorpayWebhook(rawBody, signature);

    return NextResponse.json(ok(result, "Webhook processed"));
  } catch (error) {
    return handleApiError(error);
  }
}