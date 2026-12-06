import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { getCategories } from "@/modules/catalog/catalog.service";

export const dynamic = "force-dynamic";

export async function GET() {
  const data = await getCategories();
  return NextResponse.json(ok(data));
}