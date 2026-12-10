import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import {
  createCustomerAddress,
  listCustomerAddresses,
} from "@/modules/geo/geo.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user } = await requireSessionContext(request);
    const addresses = await listCustomerAddresses(user.id);
    return NextResponse.json(ok(addresses));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const { user } = await requireSessionContext(request);
    const body = await request.json();
    const created = await createCustomerAddress(user.id, body);
    return NextResponse.json(ok(created, "Address saved"), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}