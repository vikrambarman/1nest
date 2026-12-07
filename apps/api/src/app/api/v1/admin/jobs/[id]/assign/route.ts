import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { assignJob } from "@/modules/jobs/job.service";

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
    const body = await request.json();

    const job = await assignJob(id, body);

    return NextResponse.json(ok(job, "Job assigned"));
  } catch (error) {
    return handleApiError(error);
  }
}