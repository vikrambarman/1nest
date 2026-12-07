import { NextResponse } from "next/server";
import { z } from "zod";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireWorkerContext } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PaymentMethod, PaymentStatus, SettlementStatus } from "@1nest/db";

export const dynamic = "force-dynamic";

const submitSettlementSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be YYYY-MM-DD"),
  note: z.string().trim().max(1000).optional(),
});

export async function POST(request: Request) {
  try {
    const { user } = await requireWorkerContext(request);

    const body = await request.json();
    const input = submitSettlementSchema.parse(body);

    const start = new Date(`${input.date}T00:00:00`);
    const end = new Date(`${input.date}T23:59:59.999`);

    const payments = await prisma.payment.findMany({
      where: {
        collectedById: user.id,
        status: PaymentStatus.SUCCESS,
        method: {
          in: [PaymentMethod.CASH, PaymentMethod.UPI],
        },
        paidAt: {
          gte: start,
          lte: end,
        },
      },
    });

    const totalCash = payments
      .filter((payment) => payment.method === PaymentMethod.CASH)
      .reduce((sum, payment) => sum + Number(payment.amount), 0);

    const totalUpi = payments
      .filter((payment) => payment.method === PaymentMethod.UPI)
      .reduce((sum, payment) => sum + Number(payment.amount), 0);

    const totalCollected = totalCash + totalUpi;

    const settlement = await prisma.dailySettlement.upsert({
      where: {
        workerId_date: {
          workerId: user.id,
          date: start,
        },
      },
      update: {
        totalCash: totalCash.toFixed(2),
        totalUpi: totalUpi.toFixed(2),
        totalCollected: totalCollected.toFixed(2),
        status: SettlementStatus.SUBMITTED,
        note: input.note ?? null,
        submittedAt: new Date(),
      },
      create: {
        workerId: user.id,
        date: start,
        totalCash: totalCash.toFixed(2),
        totalUpi: totalUpi.toFixed(2),
        totalCollected: totalCollected.toFixed(2),
        status: SettlementStatus.SUBMITTED,
        note: input.note ?? null,
        submittedAt: new Date(),
      },
    });

    return NextResponse.json(ok(settlement, "Settlement submitted"));
  } catch (error) {
    return handleApiError(error);
  }
}