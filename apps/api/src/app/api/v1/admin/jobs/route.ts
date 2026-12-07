import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import {
  createJob,
  getAdminJobs,
} from "@/modules/jobs/job.service";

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

    const jobs = await getAdminJobs(requestId);

    return NextResponse.json(ok(jobs));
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
    const job = await createJob(body);

    return NextResponse.json(ok(job, "Job created"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}