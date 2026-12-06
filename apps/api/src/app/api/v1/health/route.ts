import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    ok({
      service: "1nest-api",
      status: "healthy",
      timestamp: new Date().toISOString(),
    })
  );
}