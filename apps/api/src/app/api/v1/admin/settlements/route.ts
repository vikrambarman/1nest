import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma, SettlementStatus } from "@1nest/db";

export const dynamic = "force-dynamic";

function normalizeDateRange(dateInput: string) {
  const start = new Date(`${dateInput}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime())) return null;
  const end = new Date(`${dateInput}T23:59:59.999Z`);
  return { start, end };
}

export async function GET(request: Request) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const statusParam = url.searchParams.get("status")?.trim().toUpperCase() ?? "";
    const validStatus = Object.values(SettlementStatus).includes(
      statusParam as SettlementStatus
    )
      ? (statusParam as SettlementStatus)
      : undefined;

    const settlements = await prisma.dailySettlement.findMany({
      where: {
        ...(validStatus ? { status: validStatus } : {}),
      },
      orderBy: { date: "desc" },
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

    return NextResponse.json(ok(settlements));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const body = await request.json();
    const workerId = String(body?.workerId ?? "").trim();
    const dateStr = String(body?.date ?? "").trim();
    const note =
      typeof body?.note === "string" && body.note.trim()
        ? body.note.trim()
        : null;

    if (!workerId) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Worker ID is required"),
        { status: 400 }
      );
    }

    const range = normalizeDateRange(dateStr);
    if (!range) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Valid date (YYYY-MM-DD) is required"),
        { status: 400 }
      );
    }

    const worker = await prisma.user.findUnique({
      where: { id: workerId },
      select: { id: true },
    });

    if (!worker) {
      return NextResponse.json(fail("NOT_FOUND", "Worker not found"), {
        status: 404,
      });
    }

    // Aggregate only confirmed paid payments for completed jobs of this worker on the selected date
    const completedJobs = await prisma.job.findMany({
      where: {
        workerId,
        status: "COMPLETED" as never,
        OR: [
          { completedAt: { gte: range.start, lte: range.end } },
          {
            completedAt: null,
            updatedAt: { gte: range.start, lte: range.end },
          },
        ],
      },
      select: {
        id: true,
        request: {
          select: {
            payments: {
              where: {
                status: { in: ["SUCCESS", "PAID"] as never[] },
              },
              select: {
                amount: true,
                method: true,
              },
            },
          },
        },
      },
    });

    let totalCash = 0;
    let totalUpi = 0;

    for (const job of completedJobs) {
      for (const p of job.request?.payments ?? []) {
        const amt = Number(p.amount || 0);
        if (!Number.isFinite(amt)) continue;
        if ((p.method ?? "").toUpperCase() === "CASH") {
          totalCash += amt;
        } else {
          totalUpi += amt;
        }
      }
    }

    totalCash = Number(totalCash.toFixed(2));
    totalUpi = Number(totalUpi.toFixed(2));
    const totalCollected = Number((totalCash + totalUpi).toFixed(2));

    const existing = await prisma.dailySettlement.findUnique({
      where: {
        workerId_date: {
          workerId,
          date: range.start,
        },
      },
      select: { id: true },
    });

    const settlement = existing
      ? await prisma.dailySettlement.update({
          where: { id: existing.id },
          data: {
            totalCash,
            totalUpi,
            totalCollected,
            ...(note !== null ? { note } : {}),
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
            createdAt: true,
          },
        })
      : await prisma.dailySettlement.create({
          data: {
            workerId,
            date: range.start,
            totalCash,
            totalUpi,
            totalCollected,
            status: SettlementStatus.DRAFT,
            note,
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
            createdAt: true,
          },
        });

    return NextResponse.json(
      ok(
        settlement,
        existing ? "Settlement recalculated" : "Settlement generated"
      ),
      { status: existing ? 200 : 201 }
    );
  } catch (error) {
    return handleApiError(error);
  }
}