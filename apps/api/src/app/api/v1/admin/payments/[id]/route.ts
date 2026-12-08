import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma } from "@1nest/db";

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

    const payment = await prisma.payment.findUnique({
      where: { id },
      select: {
        id: true,
        paymentNumber: true,
        purpose: true,
        method: true,
        status: true,
        amount: true,
        currency: true,
        gatewayProvider: true,
        gatewayOrderId: true,
        gatewayPaymentId: true,
        failedReason: true,
        note: true,
        paidAt: true,
        createdAt: true,
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
          },
        },
        request: {
          select: {
            id: true,
            reference: true,
            customerName: true,
            customerPhone: true,
            service: {
              select: { name: true },
            },
          },
        },
        estimate: {
          select: {
            id: true,
            estimateNumber: true,
            totalAmount: true,
          },
        },
        refunds: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            amount: true,
            status: true,
            reason: true,
            createdAt: true,
          },
        },
      },
    });

    if (!payment) {
      return NextResponse.json(fail("NOT_FOUND", "Payment not found"), {
        status: 404,
      });
    }

    return NextResponse.json(ok(payment));
  } catch (error) {
    return handleApiError(error);
  }
}