import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma } from "@1nest/db";

export const dynamic = "force-dynamic";

function generateReference() {
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `REQ-${suffix}`;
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
    const search = url.searchParams.get("search")?.trim() ?? "";
    const status = url.searchParams.get("status")?.trim().toUpperCase() ?? "";

    const requests = await prisma.serviceRequest.findMany({
      where: {
        ...(status && status !== "ALL" ? { status: status as never } : {}),
        ...(search
          ? {
              OR: [
                { reference: { contains: search, mode: "insensitive" } },
                { customerName: { contains: search, mode: "insensitive" } },
                { customerPhone: { contains: search, mode: "insensitive" } },
                { customerEmail: { contains: search, mode: "insensitive" } },
                {
                  service: {
                    name: { contains: search, mode: "insensitive" },
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: { createdAt: "desc" },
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
        createdAt: true,
        updatedAt: true,
        service: {
          select: {
            id: true,
            name: true,
            slug: true,
          },
        },
        _count: {
          select: {
            estimates: true,
            payments: true,
            jobs: true,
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

    return NextResponse.json(ok(requests));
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
    const serviceId = String(body?.serviceId ?? "").trim();
    const customerName = String(body?.customerName ?? "").trim();
    const customerPhone = String(body?.customerPhone ?? "").trim();
    const customerEmail =
      typeof body?.customerEmail === "string" && body.customerEmail.trim()
        ? body.customerEmail.trim()
        : null;
    const customerAddress =
      typeof body?.customerAddress === "string" && body.customerAddress.trim()
        ? body.customerAddress.trim()
        : null;
    const notes =
      typeof body?.notes === "string" && body.notes.trim()
        ? body.notes.trim()
        : null;
    const source =
      typeof body?.source === "string" && body.source.trim()
        ? body.source.trim().toUpperCase()
        : "ADMIN";

    if (!serviceId) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Service is required"),
        { status: 400 }
      );
    }
    if (!customerName) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Customer name is required"),
        { status: 400 }
      );
    }
    if (!customerPhone || customerPhone.length < 10) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Valid 10-digit customer phone is required"),
        { status: 400 }
      );
    }

    const service = await prisma.service.findUnique({
      where: { id: serviceId },
      select: { id: true },
    });

    if (!service) {
      return NextResponse.json(
        fail("NOT_FOUND", "Selected service not found"),
        { status: 404 }
      );
    }

    const linkedUser = await prisma.user.findUnique({
      where: { phone: customerPhone },
      select: { id: true },
    });

    const created = await prisma.$transaction(async (tx) => {
      const reqRecord = await tx.serviceRequest.create({
        data: {
          reference: generateReference(),
          serviceId: service.id,
          userId: linkedUser?.id ?? null,
          status: "NEW",
          source: source as never,
          customerName,
          customerPhone,
          customerEmail,
          customerAddress,
          notes,
        },
        select: {
          id: true,
          reference: true,
          status: true,
          source: true,
          customerName: true,
          customerPhone: true,
          createdAt: true,
          service: {
            select: { id: true, name: true },
          },
        },
      });

      await tx.requestStatusHistory.create({
        data: {
          requestId: reqRecord.id,
          fromStatus: null,
          toStatus: "NEW",
          note: "Created from admin console",
        },
      });

      return reqRecord;
    });

    return NextResponse.json(ok(created, "Service request created"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}