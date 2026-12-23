import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { sendEstimate } from "@/modules/estimates/estimate.service";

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
    const body = await request.json().catch(() => ({}));
    const channels = Array.isArray(body?.channels) ? body.channels : ["EMAIL"];

    const estimate = await sendEstimate(id, { channels });

    return NextResponse.json(ok(estimate, "Estimate sent"));
  } catch (error) {
    return handleApiError(error);
  }
}
