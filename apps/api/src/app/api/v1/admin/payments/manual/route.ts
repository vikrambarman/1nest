import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { createAdminManualPayment } from "@/modules/payments/payment.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const body = await request.json();
    const payment = await createAdminManualPayment(body);

    return NextResponse.json(ok(payment, "Manual payment recorded"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}