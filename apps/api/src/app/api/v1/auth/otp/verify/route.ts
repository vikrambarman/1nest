import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { verifyOtpSchema } from "@/modules/auth/auth.schema";
import { verifyOtp } from "@/modules/auth/auth.service";

export const dynamic = "force-dynamic";

const SESSION_COOKIE = "onenest_session";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = verifyOtpSchema.parse(body);

    const data = await verifyOtp(input, {
      userAgent: request.headers.get("user-agent") ?? undefined,
      ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
    });

    const response = NextResponse.json(
      ok(data, "Login successful"),
      { status: 200 }
    );

    const cookieDomain = process.env.COOKIE_DOMAIN || (process.env.NODE_ENV === "production" ? ".1nest.in" : undefined);

    response.cookies.set(SESSION_COOKIE, data.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      ...(cookieDomain ? { domain: cookieDomain } : {}),
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}
