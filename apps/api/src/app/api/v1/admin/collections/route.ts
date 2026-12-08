import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma } from "@1nest/db";

export const dynamic = "force-dynamic";

const CONFIRMED_PAID_STATUSES = ["PAID", "SUCCESS"] as const;
const INITIATED_STATUSES = ["INITIATED", "PENDING", "AUTHORIZED", "PROCESSING"] as const;
const FAILED_STATUSES = ["FAILED", "CANCELLED", "EXPIRED", "DECLINED"] as const;
const REFUNDED_STATUSES = ["REFUNDED", "PARTIALLY_REFUNDED"] as const;

function classifyStatus(rawStatus?: string | null) {
  const s = (rawStatus ?? "").trim().toUpperCase();
  if ((CONFIRMED_PAID_STATUSES as readonly string[]).includes(s)) return "PAID";
  if ((REFUNDED_STATUSES as readonly string[]).includes(s)) return "REFUNDED";
  if ((FAILED_STATUSES as readonly string[]).includes(s)) return "FAILED";
  return "INITIATED";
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
    const methodFilter = url.searchParams.get("method")?.trim().toUpperCase() ?? "";
    const dateFrom = url.searchParams.get("from")?.trim() ?? "";
    const dateTo = url.searchParams.get("to")?.trim() ?? "";

    const startDate = dateFrom ? new Date(`${dateFrom}T00:00:00.000Z`) : null;
    const endDate = dateTo ? new Date(`${dateTo}T23:59:59.999Z`) : null;

    const payments = await prisma.payment.findMany({
      where: {
        ...(methodFilter && methodFilter !== "ALL"
          ? { method: methodFilter as never }
          : {}),
        ...(startDate && !Number.isNaN(startDate.getTime())
          ? {
              createdAt: {
                gte: startDate,
                ...(endDate && !Number.isNaN(endDate.getTime())
                  ? { lte: endDate }
                  : {}),
              },
            }
          : {}),
      },
      orderBy: [{ paidAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        paymentNumber: true,
        purpose: true,
        method: true,
        status: true,
        amount: true,
        currency: true,
        paidAt: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
          },
        },
        request: {
          select: {
            id: true,
            reference: true,
            customerName: true,
            customerPhone: true,
            service: {
              select: { id: true, name: true },
            },
          },
        },
        estimate: {
          select: {
            id: true,
            estimateNumber: true,
          },
        },
      },
    });

    let confirmedPaidAmount = 0;
    let confirmedPaidCount = 0;
    let cashCollected = 0;
    let upiOrOnlineCollected = 0;
    let initiatedAmount = 0;
    let initiatedCount = 0;
    let failedAmount = 0;
    let failedCount = 0;
    let refundedAmount = 0;
    let refundedCount = 0;

    const byPurposeMap = new Map<
      string,
      { purpose: string; confirmedAmount: number; confirmedCount: number; totalCount: number }
    >();

    for (const p of payments) {
      const amt = Number(p.amount || 0);
      const safeAmt = Number.isFinite(amt) ? amt : 0;
      const bucket = classifyStatus(p.status);
      const purposeKey = (p.purpose || "GENERAL").toUpperCase();

      const purposeEntry = byPurposeMap.get(purposeKey) ?? {
        purpose: purposeKey,
        confirmedAmount: 0,
        confirmedCount: 0,
        totalCount: 0,
      };
      purposeEntry.totalCount += 1;

      if (bucket === "PAID") {
        confirmedPaidAmount += safeAmt;
        confirmedPaidCount += 1;
        purposeEntry.confirmedAmount += safeAmt;
        purposeEntry.confirmedCount += 1;

        const methodUpper = (p.method || "").toUpperCase();
        if (methodUpper === "CASH") {
          cashCollected += safeAmt;
        } else {
          upiOrOnlineCollected += safeAmt;
        }
      } else if (bucket === "INITIATED") {
        initiatedAmount += safeAmt;
        initiatedCount += 1;
      } else if (bucket === "FAILED") {
        failedAmount += safeAmt;
        failedCount += 1;
      } else if (bucket === "REFUNDED") {
        refundedAmount += safeAmt;
        refundedCount += 1;
      }

      byPurposeMap.set(purposeKey, purposeEntry);
    }

    return NextResponse.json(
      ok({
        summary: {
          confirmedPaidAmount: Number(confirmedPaidAmount.toFixed(2)),
          confirmedPaidCount,
          cashCollected: Number(cashCollected.toFixed(2)),
          upiOrOnlineCollected: Number(upiOrOnlineCollected.toFixed(2)),
          initiatedAmount: Number(initiatedAmount.toFixed(2)),
          initiatedCount,
          failedAmount: Number(failedAmount.toFixed(2)),
          failedCount,
          refundedAmount: Number(refundedAmount.toFixed(2)),
          refundedCount,
          statusBuckets: {
            paid: CONFIRMED_PAID_STATUSES,
            initiated: INITIATED_STATUSES,
            failed: FAILED_STATUSES,
            refunded: REFUNDED_STATUSES,
          },
        },
        byPurpose: Array.from(byPurposeMap.values()).map((entry) => ({
          ...entry,
          confirmedAmount: Number(entry.confirmedAmount.toFixed(2)),
        })),
        items: payments,
      })
    );
  } catch (error) {
    return handleApiError(error);
  }
}