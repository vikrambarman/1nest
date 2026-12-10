import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { getCustomerRequestTracking } from "@/modules/geo/geo.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const { user } = await requireSessionContext(request);
    const { id } = await context.params;
    const tracking = await getCustomerRequestTracking(id, user.id);
    return NextResponse.json(ok(tracking));
  } catch (error) {
    return handleApiError(error);
  }
}