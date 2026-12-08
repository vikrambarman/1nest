import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma } from "@1nest/db";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

type RawLineItem = {
  name?: string;
  description?: string | null;
  type?: string;
  quantity?: number | string;
  unitPrice?: number | string;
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

    const estimate = await prisma.estimate.findUnique({
      where: { id },
      select: {
        id: true,
        estimateNumber: true,
        requestId: true,
        status: true,
        currency: true,
        subtotal: true,
        discountAmount: true,
        taxRate: true,
        taxAmount: true,
        totalAmount: true,
        customerNote: true,
        adminNote: true,
        rejectionReason: true,
        validUntil: true,
        sentAt: true,
        approvedAt: true,
        rejectedAt: true,
        createdAt: true,
        updatedAt: true,
        request: {
          select: {
            id: true,
            reference: true,
            status: true,
            customerName: true,
            customerPhone: true,
            customerEmail: true,
            customerAddress: true,
            userId: true,
            service: {
              select: { id: true, name: true },
            },
          },
        },
        items: {
          orderBy: { sortOrder: "asc" },
          select: {
            id: true,
            name: true,
            description: true,
            type: true,
            quantity: true,
            unitPrice: true,
            amount: true,
            sortOrder: true,
          },
        },
        payments: {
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
          },
        },
      },
    });

    if (!estimate) {
      return NextResponse.json(fail("NOT_FOUND", "Estimate not found"), {
        status: 404,
      });
    }

    return NextResponse.json(ok(estimate));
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

    const existing = await prisma.estimate.findUnique({
      where: { id },
      select: {
        id: true,
        requestId: true,
        status: true,
        subtotal: true,
        discountAmount: true,
        taxRate: true,
        sentAt: true,
        approvedAt: true,
        rejectedAt: true,
      },
    });

    if (!existing) {
      return NextResponse.json(fail("NOT_FOUND", "Estimate not found"), {
        status: 404,
      });
    }

    const nextStatus =
      typeof body?.status === "string" && body.status.trim()
        ? body.status.trim().toUpperCase()
        : existing.status;

    const discountAmount =
      body?.discountAmount !== undefined
        ? Math.max(0, Number(body.discountAmount) || 0)
        : Number(existing.discountAmount || 0);

    const taxRate =
      body?.taxRate !== undefined
        ? Math.max(0, Number(body.taxRate) || 0)
        : Number(existing.taxRate || 0);

    const hasItemsPayload = Array.isArray(body?.items);
    let normalizedItems: Array<{
      name: string;
      description: string | null;
      type: never;
      quantity: number;
      unitPrice: number;
      amount: number;
      sortOrder: number;
    }> = [];

    let subtotal = Number(existing.subtotal || 0);

    if (hasItemsPayload) {
      normalizedItems = (body.items as RawLineItem[])
        .map((item, idx) => {
          const name = String(item?.name ?? "").trim();
          const quantity = Number(item?.quantity ?? 1);
          const unitPrice = Number(item?.unitPrice ?? 0);
          const rawType = String(item?.type ?? "SERVICE").trim().toUpperCase();
          const type = ["MATERIAL", "LABOR", "SERVICE", "ADJUSTMENT"].includes(
            rawType
          )
            ? rawType
            : "SERVICE";
          const amount = Number((quantity * unitPrice).toFixed(2));

          return {
            name,
            description:
              typeof item?.description === "string" && item.description.trim()
                ? item.description.trim()
                : null,
            type: type as never,
            quantity: Number.isFinite(quantity) && quantity > 0 ? quantity : 1,
            unitPrice: Number.isFinite(unitPrice) ? unitPrice : 0,
            amount: Number.isFinite(amount) ? amount : 0,
            sortOrder: idx,
          };
        })
        .filter((item) => item.name.length > 0);

      if (normalizedItems.length === 0) {
        return NextResponse.json(
          fail("VALIDATION_ERROR", "At least one line item is required"),
          { status: 400 }
        );
      }

      subtotal = Number(
        normalizedItems.reduce((sum, item) => sum + item.amount, 0).toFixed(2)
      );
    }

    const taxableBase = Math.max(0, subtotal - discountAmount);
    const taxAmount = Number(((taxableBase * taxRate) / 100).toFixed(2));
    const totalAmount = Number((taxableBase + taxAmount).toFixed(2));

    const now = new Date();
    const statusTimestamps: {
      sentAt?: Date;
      approvedAt?: Date;
      rejectedAt?: Date;
    } = {};

    if (nextStatus === "SENT" && !existing.sentAt) {
      statusTimestamps.sentAt = now;
    }
    if (nextStatus === "APPROVED" && !existing.approvedAt) {
      statusTimestamps.approvedAt = now;
    }
    if (nextStatus === "REJECTED" && !existing.rejectedAt) {
      statusTimestamps.rejectedAt = now;
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (hasItemsPayload) {
        await tx.estimateItem.deleteMany({ where: { estimateId: id } });
      }

      const record = await tx.estimate.update({
        where: { id },
        data: {
          status: nextStatus as never,
          subtotal,
          discountAmount,
          taxRate,
          taxAmount,
          totalAmount,
          ...(body?.customerNote !== undefined
            ? {
                customerNote: body.customerNote
                  ? String(body.customerNote).trim()
                  : null,
              }
            : {}),
          ...(body?.adminNote !== undefined
            ? {
                adminNote: body.adminNote ? String(body.adminNote).trim() : null,
              }
            : {}),
          ...(body?.rejectionReason !== undefined
            ? {
                rejectionReason: body.rejectionReason
                  ? String(body.rejectionReason).trim()
                  : null,
              }
            : {}),
          ...(body?.validUntil !== undefined
            ? {
                validUntil: body.validUntil
                  ? new Date(String(body.validUntil))
                  : null,
              }
            : {}),
          ...statusTimestamps,
          ...(hasItemsPayload
            ? {
                items: {
                  create: normalizedItems,
                },
              }
            : {}),
        },
        select: {
          id: true,
          estimateNumber: true,
          status: true,
          subtotal: true,
          discountAmount: true,
          taxRate: true,
          taxAmount: true,
          totalAmount: true,
          updatedAt: true,
        },
      });

      if (nextStatus !== existing.status) {
        const requestStatusMap: Record<string, string> = {
          SENT: "ESTIMATE_SENT",
          APPROVED: "ESTIMATE_APPROVED",
          REJECTED: "ESTIMATE_REJECTED",
        };
        const mappedReqStatus = requestStatusMap[nextStatus];
        if (mappedReqStatus) {
          await tx.serviceRequest.update({
            where: { id: existing.requestId },
            data: { status: mappedReqStatus as never },
          });
        }
      }

      return record;
    });

    return NextResponse.json(ok(updated, "Estimate updated"));
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const { id } = await context.params;

    const existing = await prisma.estimate.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(fail("NOT_FOUND", "Estimate not found"), {
        status: 404,
      });
    }

    await prisma.estimate.delete({ where: { id } });

    return NextResponse.json(ok({ id }, "Estimate deleted"));
  } catch (error) {
    return handleApiError(error);
  }
}