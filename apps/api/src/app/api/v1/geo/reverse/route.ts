import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { reverseGeocodeCoords } from "@/modules/geo/geo.service";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const lat = url.searchParams.get("lat");
    const lng = url.searchParams.get("lng");

    const data = await reverseGeocodeCoords(lat, lng);
    return NextResponse.json(ok(data));
  } catch (error) {
    return handleApiError(error);
  }
}