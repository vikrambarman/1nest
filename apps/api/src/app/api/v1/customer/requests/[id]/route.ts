import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    const { user } = await requireSessionContext(request);
    const { id } = await context.params;

    const serviceRequest = await prisma.serviceRequest.findFirst({
      where: {
        id,
        userId: user.id,
      },
      include: {
        service: {
          select: {
            id: true,
            slug: true,
            name: true,
            tier: true,
            visitFee: true,
          },
        },
        history: {
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!serviceRequest) {
      return NextResponse.json(
        fail("REQUEST_NOT_FOUND", "Request not found"),
        { status: 404 }
      );
    }

    return NextResponse.json(ok(serviceRequest));
  } catch (error) {
    return handleApiError(error);
  }
}