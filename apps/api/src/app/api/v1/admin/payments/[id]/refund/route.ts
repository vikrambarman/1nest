import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { refundPayment } from "@/modules/payments/payment.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();

    const refund = await refundPayment(id, body);

    return NextResponse.json(ok(refund, "Refund initiated"));
  } catch (error) {
    return handleApiError(error);
  }
}