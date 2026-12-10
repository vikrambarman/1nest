import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireSessionContext } from "@/lib/session";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

const customerJobsInclude = {
  orderBy: { createdAt: "desc" as const },
  take: 1,
  select: {
    id: true,
    jobNumber: true,
    status: true,
    scheduledAt: true,
    startedAt: true,
    arrivedAt: true,
    completedAt: true,
    currentLat: true,
    currentLng: true,
    lastLocationAt: true,
    locationSharingEnabled: true,
    worker: {
      select: {
        id: true,
        name: true,
        phone: true,
      },
    },
  },
};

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
        jobs: customerJobsInclude,
      },
      orderBy: { createdAt: "desc" },
      take: 100,
    });

    return NextResponse.json(ok(requests));
  } catch (error) {
    return handleApiError(error);
  }
}