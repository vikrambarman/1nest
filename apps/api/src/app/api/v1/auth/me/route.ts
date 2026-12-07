import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { getSessionContext } from "@/lib/session";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const context = await getSessionContext(request);

  if (!context) {
    return NextResponse.json(
      fail("UNAUTHORIZED", "Not authenticated"),
      { status: 401 }
    );
  }

  return NextResponse.json(
  ok({
    user: {
      id: context.user.id,
      phone: context.user.phone,
      name: context.user.name,
      email: context.user.email,
      role: context.user.role,
      status: context.user.status,
    },
  })
);
}