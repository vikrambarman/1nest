import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { getServiceBySlug } from "@/modules/catalog/catalog.service";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ slug: string }>;
};

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { slug } = await context.params;
    const service = await getServiceBySlug(slug);

    return NextResponse.json(ok(service));
  } catch (error) {
    return handleApiError(error);
  }
}