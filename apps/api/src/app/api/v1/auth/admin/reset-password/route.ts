import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { adminResetPasswordSchema } from "@/modules/auth/auth.schema";
import { resetAdminPassword } from "@/modules/auth/auth.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = adminResetPasswordSchema.parse(body);
    const data = await resetAdminPassword(input, {
      ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
    });
    return NextResponse.json(ok(data, "Password updated"), { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
