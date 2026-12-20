import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { adminResendOtpSchema } from "@/modules/auth/auth.schema";
import { resendAdminOtp } from "@/modules/auth/auth.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = adminResendOtpSchema.parse(body);
    const data = await resendAdminOtp(input);
    return NextResponse.json(ok(data, "OTP resent"), { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
