import { NextResponse } from "next/server";
import { z } from "zod";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { updateRequestStatus } from "@/modules/requests/request.service";
import { RequestStatus } from "@1nest/db";

export const dynamic = "force-dynamic";

const updateStatusSchema = z.object({
  status: z.nativeEnum(RequestStatus),
  note: z.string().trim().max(1000).optional(),
});

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const input = updateStatusSchema.parse(body);

    const updated = await updateRequestStatus(id, input);

    return NextResponse.json(ok(updated, "Status updated"));
  } catch (error) {
    return handleApiError(error);
  }
}