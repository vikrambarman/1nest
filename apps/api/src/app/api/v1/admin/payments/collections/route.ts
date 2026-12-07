import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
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
        if (!hasAdminAccess(request)) {
            return NextResponse.json(
                fail("UNAUTHORIZED", "Admin access denied"),
                { status: 401 }
            );
        }

        const url = new URL(request.url);
        const date = url.searchParams.get("date") ?? undefined;
        const workerId = url.searchParams.get("workerId") ?? undefined;

        const range = getDateRange(date);

        const payments = await prisma.payment.findMany({
            where: {
                collectedById: workerId ? workerId : undefined,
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
                collectedBy: {
                    select: {
                        id: true,
                        name: true,
                        phone: true,
                    },
                },
                request: {
                    select: {
                        reference: true,
                    },
                },
                job: {
                    select: {
                        jobNumber: true,
                    },
                },
            },
            orderBy: { paidAt: "desc" },
            take: 200,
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