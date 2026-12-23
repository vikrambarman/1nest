import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { bulkSendEstimates } from "@/modules/estimates/estimate.service";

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
    const estimateIds = Array.isArray(body?.estimateIds)
      ? body.estimateIds
      : [];
    const channels = Array.isArray(body?.channels) ? body.channels : ["EMAIL"];

    const summary = await bulkSendEstimates(estimateIds, { channels });
    return NextResponse.json(ok(summary, "Bulk send completed"));
  } catch (error) {
    return handleApiError(error);
  }
}
