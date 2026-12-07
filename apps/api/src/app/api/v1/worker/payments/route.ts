import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { requireWorkerContext } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { PaymentMethod, PaymentStatus } from "@1nest/db";

export const dynamic = "force-dynamic";

function getDateRange(dateString?: string) {
    if (!dateString) {
        return undefined;
    }

    const start = new Date(`${dateString}T00:00:00`);
    const end = new Date(`${dateString}T23:59:59.999`);

    return { start, end };
}

export async function GET(request: Request) {
    try {
        const { user } = await requireWorkerContext(request);

        const url = new URL(request.url);
        const date = url.searchParams.get("date") ?? undefined;

        const range = getDateRange(date);

        const payments = await prisma.payment.findMany({
            where: {
                collectedById: user.id,
                status: PaymentStatus.SUCCESS,
                method: {
                    in: [PaymentMethod.CASH, PaymentMethod.UPI],
                },
                ...(range
                    ? {
                        paidAt: {
                            gte: range.start,
                            lte: range.end,
                        },
                    }
                    : {}),
            },
            include: {
                request: {
                    select: {
                        reference: true,
                        service: {
                            select: {
                                name: true,
                            },
                        },
                    },
                },
                job: {
                    select: {
                        jobNumber: true,
                    },
                },
            },
            orderBy: { paidAt: "desc" },
            take: 100,
        });

        const totalCash = payments
            .filter((payment) => payment.method === PaymentMethod.CASH)
            .reduce((sum, payment) => sum + Number(payment.amount), 0);

        const totalUpi = payments
            .filter((payment) => payment.method === PaymentMethod.UPI)
            .reduce((sum, payment) => sum + Number(payment.amount), 0);

        return NextResponse.json(
            ok({
                payments,
                totalCash: totalCash.toFixed(2),
                totalUpi: totalUpi.toFixed(2),
                totalCollected: (totalCash + totalUpi).toFixed(2),
            })
        );
    } catch (error) {
        return handleApiError(error);
    }
}