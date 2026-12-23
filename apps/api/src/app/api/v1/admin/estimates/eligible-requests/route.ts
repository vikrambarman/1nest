import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { getEstimateEligibleRequests } from "@/modules/estimates/estimate.service";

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
    const search = url.searchParams.get("search") ?? "";
    const needsEstimateOnly =
      url.searchParams.get("needsEstimateOnly") !== "false";
    const limit = Number(url.searchParams.get("limit") ?? 50);

    const rows = await getEstimateEligibleRequests({
      search,
      needsEstimateOnly,
      limit: Number.isFinite(limit) ? limit : 50,
    });

    return NextResponse.json(ok(rows));
  } catch (error) {
    return handleApiError(error);
  }
}
