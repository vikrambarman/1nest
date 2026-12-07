import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireWorkerContext } from "@/lib/session";
import { getWorkerJobById } from "@/modules/jobs/job.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const { user } = await requireWorkerContext(request);
    const { id } = await context.params;

    const job = await getWorkerJobById(id, user.id);

    return NextResponse.json(ok(job));
  } catch (error) {
    return handleApiError(error);
  }
}