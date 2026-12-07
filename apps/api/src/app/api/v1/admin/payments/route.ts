import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { getAdminPayments } from "@/modules/payments/payment.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const requestId = url.searchParams.get("requestId") ?? undefined;

    const payments = await getAdminPayments(requestId);

    return NextResponse.json(ok(payments));
  } catch (error) {
    return handleApiError(error);
  }
}