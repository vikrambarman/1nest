import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { getCustomerPayments } from "@/modules/payments/payment.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
    try {
        const { user } = await requireSessionContext(request);

        const payments = await getCustomerPayments(user.id);

        return NextResponse.json(ok(payments));
    } catch (error) {
        return handleApiError(error);
    }
}