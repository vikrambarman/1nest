import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import {
  deleteCustomerAddress,
  updateCustomerAddress,
} from "@/modules/geo/geo.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { user } = await requireSessionContext(request);
    const { id } = await context.params;
    const body = await request.json();
    const updated = await updateCustomerAddress(user.id, id, body);
    return NextResponse.json(ok(updated, "Address updated"));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const { user } = await requireSessionContext(request);
    const { id } = await context.params;
    const deleted = await deleteCustomerAddress(user.id, id);
    return NextResponse.json(ok(deleted, "Address deleted"));
  } catch (error) {
    return handleApiError(error);
  }
}