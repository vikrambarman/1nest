import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user } = await requireSessionContext(request);

    const requests = await prisma.serviceRequest.findMany({
      where: { userId: user.id },
      include: {
        service: {
          select: {
            id: true,
            slug: true,
            name: true,
            tier: true,
            visitFee: true,
            basePrice: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json(ok(requests));
  } catch (error) {
    return handleApiError(error);
  }
}