import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { getServices } from "@/modules/catalog/catalog.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const categorySlug = url.searchParams.get("category") ?? undefined;

  const data = await getServices(categorySlug);

  return NextResponse.json(ok(data));
}