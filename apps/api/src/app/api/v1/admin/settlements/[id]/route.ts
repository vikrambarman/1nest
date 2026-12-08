import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma, SettlementStatus } from "@1nest/db";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const settlement = await prisma.dailySettlement.findUnique({
      where: { id },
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
        createdAt: true,
        updatedAt: true,
        worker: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
      },
    });

    if (!settlement) {
      return NextResponse.json(fail("NOT_FOUND", "Settlement not found"), {
        status: 404,
      });
    }

    const start = new Date(settlement.date);
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(settlement.date);
    end.setUTCHours(23, 59, 59, 999);

    const payments = await prisma.payment.findMany({
      where: {
        OR: [
          { paidAt: { gte: start, lte: end } },
          { createdAt: { gte: start, lte: end } },
        ],
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        paymentNumber: true,
        purpose: true,
        method: true,
        status: true,
        amount: true,
        paidAt: true,
        createdAt: true,
        user: {
          select: { id: true, name: true, phone: true },
        },
        request: {
          select: {
            id: true,
            reference: true,
            customerName: true,
            customerPhone: true,
          },
        },
      },
    });

    return NextResponse.json(
      ok({
        ...settlement,
        payments,
      })
    );
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();

    const existing = await prisma.dailySettlement.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        submittedAt: true,
        approvedAt: true,
      },
    });

    if (!existing) {
      return NextResponse.json(fail("NOT_FOUND", "Settlement not found"), {
        status: 404,
      });
    }

    const rawStatus =
      typeof body?.status === "string" && body.status.trim()
        ? body.status.trim().toUpperCase()
        : existing.status;

    const nextStatus = Object.values(SettlementStatus).includes(
      rawStatus as SettlementStatus
    )
      ? (rawStatus as SettlementStatus)
      : existing.status;

    const now = new Date();
    const timestamps: { submittedAt?: Date; approvedAt?: Date } = {};
    if (nextStatus === SettlementStatus.SUBMITTED && !existing.submittedAt) {
      timestamps.submittedAt = now;
    }
    if (nextStatus === SettlementStatus.APPROVED && !existing.approvedAt) {
      timestamps.approvedAt = now;
    }

    const updated = await prisma.dailySettlement.update({
      where: { id },
      data: {
        status: nextStatus,
        ...timestamps,
        ...(body?.note !== undefined
          ? { note: body.note ? String(body.note).trim() : null }
          : {}),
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

    return NextResponse.json(ok(updated, "Settlement updated"));
  } catch (error) {
    return handleApiError(error);
  }
}