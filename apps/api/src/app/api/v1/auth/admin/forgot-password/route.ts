import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { adminForgotPasswordSchema } from "@/modules/auth/auth.schema";
import { requestAdminPasswordReset } from "@/modules/auth/auth.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = adminForgotPasswordSchema.parse(body);
    const data = await requestAdminPasswordReset(input);
    return NextResponse.json(ok(data, "Password reset OTP sent"), {
      status: 200,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
