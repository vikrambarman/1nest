import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireWorkerContext } from "@/lib/session";
import { getWorkerJobs } from "@/modules/jobs/job.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user } = await requireWorkerContext(request);

    const jobs = await getWorkerJobs(user.id);

    return NextResponse.json(ok(jobs));
  } catch (error) {
    return handleApiError(error);
  }
}