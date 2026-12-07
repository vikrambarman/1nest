import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { getCustomerEstimates } from "@/modules/estimates/estimate.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user } = await requireSessionContext(request);

    const estimates = await getCustomerEstimates(user.id);

    return NextResponse.json(ok(estimates));
  } catch (error) {
    return handleApiError(error);
  }
}