import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { createCustomerGatewayPayment } from "@/modules/payments/payment.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { user } = await requireSessionContext(request);

    const body = await request.json();
    const payment = await createCustomerGatewayPayment(user.id, body);

    return NextResponse.json(ok(payment, "Payment initiated"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}