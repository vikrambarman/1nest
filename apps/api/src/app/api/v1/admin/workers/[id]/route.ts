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

    const worker = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
        jobs: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            jobNumber: true,
            status: true,
            scheduledAt: true,
            completedAt: true,
            createdAt: true,
            request: {
              select: {
                id: true,
                reference: true,
                service: {
                  select: { name: true },
                },
              },
            },
          },
        },
        collectedPayments: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            paymentNumber: true,
            purpose: true,
            amount: true,
            method: true,
            status: true,
            paidAt: true,
            createdAt: true,
          },
        },
        settlements: {
          orderBy: { date: "desc" },
          select: {
            id: true,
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
        },
      },
    });

    if (!worker) {
      return NextResponse.json(fail("NOT_FOUND", "Worker not found"), {
        status: 404,
      });
    }

    return NextResponse.json(ok(worker));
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

    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(fail("NOT_FOUND", "Worker not found"), {
        status: 404,
      });
    }

    const data: {
      name?: string | null;
      phone?: string;
      email?: string | null;
    } = {};

    if (body?.name !== undefined) {
      data.name = body.name ? String(body.name).trim() : null;
    }
    if (body?.phone !== undefined) {
      const phone = String(body.phone).trim();
      if (phone.length < 10) {
        return NextResponse.json(
          fail("VALIDATION_ERROR", "Valid phone number is required"),
          { status: 400 }
        );
      }
      data.phone = phone;
    }
    if (body?.email !== undefined) {
      data.email = body.email ? String(body.email).trim() : null;
    }

    const updated = await prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        name: true,
        phone: true,
        email: true,
        role: true,
        status: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(ok(updated, "Worker updated"));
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

    const existing = await prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });

    if (!existing) {
      return NextResponse.json(fail("NOT_FOUND", "Worker not found"), {
        status: 404,
      });
    }

    await prisma.user.delete({ where: { id } });

    return NextResponse.json(ok({ id }, "Worker deleted"));
  } catch (error) {
    return handleApiError(error);
  }
}