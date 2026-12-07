import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import {
  getWorkers,
  createWorker,
} from "@/modules/workers/worker.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const workers = await getWorkers();

    return NextResponse.json(ok(workers));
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
    const worker = await createWorker(body);

    return NextResponse.json(ok(worker, "Worker created"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}