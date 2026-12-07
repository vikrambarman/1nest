import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireWorkerContext } from "@/lib/session";
import { updateWorkerJobStatus } from "@/modules/jobs/job.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { user } = await requireWorkerContext(request);
    const { id } = await context.params;

    const body = await request.json();
    const job = await updateWorkerJobStatus(id, user.id, body);

    return NextResponse.json(ok(job, "Job status updated"));
  } catch (error) {
    return handleApiError(error);
  }
}