import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { getCustomerPaymentByNumber } from "@/modules/payments/payment.service";

export const dynamic = "force-dynamic";

type RouteContext = {
    params: Promise<{ paymentNumber: string }>;
};

export async function GET(request: Request, context: RouteContext) {
    try {
        const { user } = await requireSessionContext(request);
        const { paymentNumber } = await context.params;

        const payment = await getCustomerPaymentByNumber(
            paymentNumber,
            user.id
        );

        return NextResponse.json(ok(payment));
    } catch (error) {
        return handleApiError(error);
    }
}