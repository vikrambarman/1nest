import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireWorkerContext } from "@/lib/session";
import {
  recordWorkerJobLocation,
  toggleWorkerJobLocationSharing,
} from "@/modules/geo/geo.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    const { user } = await requireWorkerContext(request);
    const { id } = await context.params;
    const body = await request.json();

    const updated = await recordWorkerJobLocation(id, user.id, body);
    return NextResponse.json(ok(updated, "Location updated"));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { user } = await requireWorkerContext(request);
    const { id } = await context.params;
    const body = await request.json();
    const enabled = Boolean(body?.enabled);

    const updated = await toggleWorkerJobLocationSharing(id, user.id, enabled);
    return NextResponse.json(
      ok(updated, enabled ? "Location sharing started" : "Location sharing stopped")
    );
  } catch (error) {
    return handleApiError(error);
  }
}