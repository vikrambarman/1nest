import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { sendOtpSchema } from "@/modules/auth/auth.schema";
import { sendOtp } from "@/modules/auth/auth.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = sendOtpSchema.parse(body);

    const data = await sendOtp(input);

    return NextResponse.json(ok(data, "OTP sent"));
  } catch (error) {
    return handleApiError(error);
  }
}
