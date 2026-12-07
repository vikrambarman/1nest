import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { rejectEstimate } from "@/modules/estimates/estimate.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { user } = await requireSessionContext(request);
    const { id } = await context.params;

    const body = await request.json();
    const estimate = await rejectEstimate(id, user.id, body);

    return NextResponse.json(ok(estimate, "Estimate rejected"));
  } catch (error) {
    return handleApiError(error);
  }
}