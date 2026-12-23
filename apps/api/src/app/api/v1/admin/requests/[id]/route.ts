import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma } from "@/lib/prisma";
import { notifyRequestStatusChanged } from "@/modules/notifications/notification.service";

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

    const serviceRequest = await prisma.serviceRequest.findUnique({
      where: { id },
      select: {
        id: true,
        reference: true,
        serviceId: true,
        userId: true,
        status: true,
        source: true,
        customerName: true,
        customerPhone: true,
        customerEmail: true,
        customerAddress: true,
        preferredAt: true,
        notes: true,
        adminNotes: true,
        formData: true,
        createdAt: true,
        updatedAt: true,
        service: {
          select: {
            id: true,
            name: true,
            slug: true,
            tier: true,
            executionType: true,
            collectionType: true,
            visitFee: true,
            basePrice: true,
          },
        },
        user: {
          select: {
            id: true,
            name: true,
            phone: true,
            email: true,
            status: true,
          },
        },
        history: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            fromStatus: true,
            toStatus: true,
            note: true,
            createdAt: true,
          },
        },
        estimates: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            estimateNumber: true,
            status: true,
            subtotal: true,
            discountAmount: true,
            taxAmount: true,
            totalAmount: true,
            createdAt: true,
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
        jobs: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            jobNumber: true,
            status: true,
            scheduledAt: true,
            completedAt: true,
            createdAt: true,
            worker: {
              select: {
                id: true,
                name: true,
                phone: true,
              },
            },
          },
        },
      },
    });

    if (!serviceRequest) {
      return NextResponse.json(
        fail("NOT_FOUND", "Service request not found"),
        { status: 404 }
      );
    }

    return NextResponse.json(ok(serviceRequest));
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

    const existing = await prisma.serviceRequest.findUnique({
      where: { id },
      select: {
        id: true,
        reference: true,
        userId: true,
        customerEmail: true,
        customerPhone: true,
        status: true,
      },
    });

    if (!existing) {
      return NextResponse.json(
        fail("NOT_FOUND", "Service request not found"),
        { status: 404 }
      );
    }

    const nextStatus =
      typeof body?.status === "string" && body.status.trim()
        ? body.status.trim().toUpperCase()
        : existing.status;

    const historyNote =
      typeof body?.historyNote === "string" && body.historyNote.trim()
        ? body.historyNote.trim()
        : null;

    const channels = Array.isArray(body?.channels) ? body.channels : ["EMAIL"];

    const data: {
      status?: never;
      customerName?: string;
      customerPhone?: string;
      customerEmail?: string | null;
      customerAddress?: string | null;
      notes?: string | null;
      adminNotes?: string | null;
    } = {};

    if (typeof body?.status === "string" && body.status.trim()) {
      data.status = nextStatus as never;
    }
    if (body?.customerName !== undefined) {
      const val = String(body.customerName).trim();
      if (!val) {
        return NextResponse.json(
          fail("VALIDATION_ERROR", "Customer name cannot be empty"),
          { status: 400 }
        );
      }
      data.customerName = val;
    }
    if (body?.customerPhone !== undefined) {
      const val = String(body.customerPhone).trim();
      if (val.length < 10) {
        return NextResponse.json(
          fail("VALIDATION_ERROR", "Valid customer phone is required"),
          { status: 400 }
        );
      }
      data.customerPhone = val;
    }
    if (body?.customerEmail !== undefined) {
      data.customerEmail = body.customerEmail
        ? String(body.customerEmail).trim()
        : null;
    }
    if (body?.customerAddress !== undefined) {
      data.customerAddress = body.customerAddress
        ? String(body.customerAddress).trim()
        : null;
    }
    if (body?.notes !== undefined) {
      data.notes = body.notes ? String(body.notes).trim() : null;
    }
    if (body?.adminNotes !== undefined) {
      data.adminNotes = body.adminNotes ? String(body.adminNotes).trim() : null;
    }

    const updated = await prisma.$transaction(async (tx) => {
      const record = await tx.serviceRequest.update({
        where: { id },
        data,
        select: {
          id: true,
          reference: true,
          status: true,
          customerName: true,
          customerPhone: true,
          customerEmail: true,
          customerAddress: true,
          notes: true,
          adminNotes: true,
          updatedAt: true,
        },
      });

      if (nextStatus !== existing.status || historyNote) {
        await tx.requestStatusHistory.create({
          data: {
            requestId: id,
            fromStatus: existing.status,
            toStatus: nextStatus as never,
            note: historyNote ?? "Updated from admin console",
          },
        });
      }

      return record;
    });

    if (nextStatus !== existing.status) {
      void notifyRequestStatusChanged({
        userId: existing.userId,
        customerEmail: updated.customerEmail ?? existing.customerEmail,
        customerPhone: updated.customerPhone ?? existing.customerPhone,
        reference: existing.reference,
        fromStatus: existing.status,
        toStatus: nextStatus,
        note: historyNote,
        requestId: existing.id,
        channels,
      });
    }

    return NextResponse.json(ok(updated, "Service request updated"));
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

    const existing = await prisma.serviceRequest.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(
        fail("NOT_FOUND", "Service request not found"),
        { status: 404 }
      );
    }

    await prisma.serviceRequest.delete({ where: { id } });

    return NextResponse.json(ok({ id }, "Service request deleted"));
  } catch (error) {
    return handleApiError(error);
  }
}
