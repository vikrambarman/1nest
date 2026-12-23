import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma } from "@1nest/db";

export const dynamic = "force-dynamic";

function generateEstimateNumber() {
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `EST-${suffix}`;
}

type RawLineItem = {
  name?: string;
  description?: string | null;
  type?: string;
  quantity?: number | string;
  unitPrice?: number | string;
};

export async function GET(request: Request) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const url = new URL(request.url);
    const search = url.searchParams.get("search")?.trim() ?? "";
    const status = url.searchParams.get("status")?.trim().toUpperCase() ?? "";

    const estimates = await prisma.estimate.findMany({
      where: {
        ...(status && status !== "ALL" ? { status: status as never } : {}),
        ...(search
          ? {
            OR: [
              { estimateNumber: { contains: search, mode: "insensitive" } },
              {
                request: {
                  reference: { contains: search, mode: "insensitive" },
                },
              },
              {
                request: {
                  customerName: { contains: search, mode: "insensitive" },
                },
              },
              {
                request: {
                  customerPhone: { contains: search, mode: "insensitive" },
                },
              },
              {
                request: {
                  service: {
                    name: { contains: search, mode: "insensitive" },
                  },
                },
              },
            ],
          }
          : {}),
      },
      orderBy: { createdAt: "desc" },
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
            customerName: true,
            customerPhone: true,
            formData: true,
            service: {
              select: { id: true, name: true, tier: true },
            },
          },
        },
        _count: {
          select: {
            items: true,
            payments: true,
          },
        },
        payments: {
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            amount: true,
            status: true,
          },
        },
      },
    });

    return NextResponse.json(ok(estimates));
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
    const requestId = String(body?.requestId ?? "").trim();
    const discountAmount = Math.max(0, Number(body?.discountAmount ?? 0) || 0);
    const taxRate = Math.max(0, Number(body?.taxRate ?? 0) || 0);
    const customerNote =
      typeof body?.customerNote === "string" && body.customerNote.trim()
        ? body.customerNote.trim()
        : null;
    const adminNote =
      typeof body?.adminNote === "string" && body.adminNote.trim()
        ? body.adminNote.trim()
        : null;
    const validUntil =
      typeof body?.validUntil === "string" && body.validUntil.trim()
        ? new Date(body.validUntil)
        : null;

    if (!requestId) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Service request is required"),
        { status: 400 }
      );
    }

    const reqRecord = await prisma.serviceRequest.findUnique({
      where: { id: requestId },
      select: {
        id: true,
        service: {
          select: { tier: true },
        },
      },
    });

    if (!reqRecord) {
      return NextResponse.json(
        fail("NOT_FOUND", "Linked service request not found"),
        { status: 404 }
      );
    }

    if (reqRecord.service?.tier === "TIER1") {
      return NextResponse.json(
        fail(
          "INVALID_TIER",
          "TIER1 fixed-price services do not use estimates. Assign a worker directly."
        ),
        { status: 400 }
      );
    }

    const rawItems: RawLineItem[] = Array.isArray(body?.items) ? body.items : [];
    const normalizedItems = rawItems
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

    const subtotal = Number(
      normalizedItems.reduce((sum, item) => sum + item.amount, 0).toFixed(2)
    );
    const taxableBase = Math.max(0, subtotal - discountAmount);
    const taxAmount = Number(((taxableBase * taxRate) / 100).toFixed(2));
    const totalAmount = Number((taxableBase + taxAmount).toFixed(2));

    const created = await prisma.estimate.create({
      data: {
        estimateNumber: generateEstimateNumber(),
        requestId: reqRecord.id,
        status: "DRAFT",
        currency: "INR",
        subtotal,
        discountAmount,
        taxRate,
        taxAmount,
        totalAmount,
        customerNote,
        adminNote,
        validUntil:
          validUntil && !Number.isNaN(validUntil.getTime()) ? validUntil : null,
        items: {
          create: normalizedItems,
        },
      },
      select: {
        id: true,
        estimateNumber: true,
        requestId: true,
        status: true,
        subtotal: true,
        discountAmount: true,
        taxRate: true,
        taxAmount: true,
        totalAmount: true,
        createdAt: true,
      },
    });

    return NextResponse.json(ok(created, "Estimate created"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
