import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { getAdminRequests } from "@/modules/requests/request.service";
import { RequestStatus } from "@1nest/db";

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
    const statusParam = url.searchParams.get("status");

    const status =
      statusParam &&
      Object.values(RequestStatus).includes(statusParam as RequestStatus)
        ? (statusParam as RequestStatus)
        : undefined;

    const data = await getAdminRequests({ status });

    return NextResponse.json(ok(data));
  } catch (error) {
    return handleApiError(error);
  }
}