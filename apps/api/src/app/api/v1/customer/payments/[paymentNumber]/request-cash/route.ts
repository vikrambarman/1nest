import { NextResponse } from "next/server";
import { z } from "zod";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { requestCustomerCashPayment } from "@/modules/payments/payment.service";

export const dynamic = "force-dynamic";

const requestCashSchema = z.object({
  note: z.string().trim().max(500).optional(),
});

type RouteContext = {
  params: Promise<{ paymentNumber: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { user } = await requireSessionContext(request);
    const { paymentNumber } = await context.params;
    const body = await request.json().catch(() => ({}));
    const input = requestCashSchema.parse(body);

    const payment = await requestCustomerCashPayment({
      paymentNumber,
      userId: user.id,
      userName: user.name,
      userPhone: user.phone,
      note: input.note,
    });

    return NextResponse.json(ok(payment, "Switched to cash payment request"));
  } catch (error) {
    return handleApiError(error);
  }
}
