import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma, SettlementStatus } from "@1nest/db";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const existing = await prisma.dailySettlement.findUnique({
      where: { id },
      select: { id: true, status: true, approvedAt: true },
    });

    if (!existing) {
      return NextResponse.json(fail("NOT_FOUND", "Settlement not found"), {
        status: 404,
      });
    }

    const settled = await prisma.dailySettlement.update({
      where: { id },
      data: {
        status: SettlementStatus.APPROVED,
        approvedAt: existing.approvedAt ?? new Date(),
      },
      select: {
        id: true,
        workerId: true,
        date: true,
        totalCash: true,
        totalUpi: true,
        totalCollected: true,
        status: true,
        note: true,
        submittedAt: true,
        approvedAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(ok(settled, "Daily settlement approved"));
  } catch (error) {
    return handleApiError(error);
  }
}