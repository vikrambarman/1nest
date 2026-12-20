import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { adminLoginSchema } from "@/modules/auth/auth.schema";
import { loginAdmin } from "@/modules/auth/auth.service";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = adminLoginSchema.parse(body);
    const data = await loginAdmin(input);
    return NextResponse.json(ok(data, "Admin OTP sent"), { status: 200 });
  } catch (error) {
    return handleApiError(error);
  }
}
