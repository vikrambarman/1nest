import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { verifyRazorpayPayment } from "@/modules/payments/payment.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { user } = await requireSessionContext(request);

    const body = await request.json();
    const payment = await verifyRazorpayPayment(user.id, body);

    return NextResponse.json(ok(payment, "Payment verified"));
  } catch (error) {
    return handleApiError(error);
  }
}