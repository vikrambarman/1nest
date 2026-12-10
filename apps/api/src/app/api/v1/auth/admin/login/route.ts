import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { adminLoginSchema } from "@/modules/auth/auth.schema";
import { loginAdmin } from "@/modules/auth/auth.service";

export const dynamic = "force-dynamic";

const SESSION_COOKIE = "onenest_session";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const input = adminLoginSchema.parse(body);

    const data = await loginAdmin(input, {
      userAgent: request.headers.get("user-agent") ?? undefined,
      ipAddress: request.headers.get("x-forwarded-for") ?? undefined,
    });

    const response = NextResponse.json(ok(data, "Admin login successful"), {
      status: 200,
    });

    response.cookies.set(SESSION_COOKIE, data.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });

    return response;
  } catch (error) {
    return handleApiError(error);
  }
}