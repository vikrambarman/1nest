import { NextResponse, type NextRequest } from "next/server";

function splitOrigins(value?: string): string[] {
  if (!value) return [];
  return value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
}

function getAllowedOrigins(): string[] {
  return Array.from(
    new Set([
      ...splitOrigins(process.env.WEB_ORIGIN),
      ...splitOrigins(process.env.ADMIN_ORIGIN),
      ...splitOrigins(process.env.NEXT_PUBLIC_APP_URL),
      ...splitOrigins(process.env.NEXT_PUBLIC_ADMIN_URL),
      ...splitOrigins(process.env.CORS_ORIGINS),
    ])
  );
}


export function middleware(request: NextRequest) {
  const origin = request.headers.get("origin");
  const allowedOrigins = getAllowedOrigins();

  const isAllowed = origin ? allowedOrigins.includes(origin) : false;

  if (request.method === "OPTIONS") {
    const headers = new Headers();

    if (isAllowed && origin) {
      headers.set("Access-Control-Allow-Origin", origin);
      headers.set("Access-Control-Allow-Credentials", "true");
      headers.set(
        "Access-Control-Allow-Methods",
        "GET,POST,PATCH,PUT,DELETE,OPTIONS"
      );
      headers.set(
        "Access-Control-Allow-Headers",
        "Content-Type, Authorization, x-admin-key"
      );
      headers.set("Vary", "Origin");
    }

    return new NextResponse(null, {
      status: 204,
      headers,
    });
  }

  const response = NextResponse.next();

  if (isAllowed && origin) {
    response.headers.set("Access-Control-Allow-Origin", origin);
    response.headers.set("Access-Control-Allow-Credentials", "true");
    response.headers.set("Vary", "Origin");
  }

  return response;
}

export const config = {
  matcher: "/api/:path*",
};
