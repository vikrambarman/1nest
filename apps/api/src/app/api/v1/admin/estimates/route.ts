import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import {
  createEstimate,
  getAdminEstimates,
} from "@/modules/estimates/estimate.service";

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

    const data = await getAdminEstimates(requestId);

    return NextResponse.json(ok(data));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const body = await request.json();
    const estimate = await createEstimate(body);

    return NextResponse.json(ok(estimate, "Estimate created"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}