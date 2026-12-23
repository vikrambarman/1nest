import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { getSessionContext } from "@/lib/session";
import { revokeSession } from "@/modules/auth/auth.service";

export const dynamic = "force-dynamic";

const SESSION_COOKIE = "onenest_session";

export async function POST(request: Request) {
  const context = await getSessionContext(request);

  if (context) {
    await revokeSession(context.session.id);
  }

  const response = NextResponse.json(ok(null, "Logged out"));
  const cookieDomain =
    process.env.COOKIE_DOMAIN ||
    (process.env.NODE_ENV === "production" ? ".1nest.in" : undefined);

  response.cookies.set(SESSION_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    ...(cookieDomain ? { domain: cookieDomain } : {}),
    maxAge: 0,
  });

  return response;
}
