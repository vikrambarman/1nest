import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import {
  CollectionType,
  ExecutionType,
  prisma,
  ServiceTier,
} from "@1nest/db";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function parseOptionalDecimal(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Number(num.toFixed(2)) : null;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const service = await prisma.service.findUnique({
      where: { id },
      select: {
        id: true,
        slug: true,
        categoryId: true,
        name: true,
        shortDescription: true,
        description: true,
        tier: true,
        executionType: true,
        collectionType: true,
        visitFee: true,
        cancellationFee: true,
        basePrice: true,
        gstEnabled: true,
        gstRate: true,
        isTrending: true,
        trendingPriority: true,
        seasonTag: true,
        trendingUntil: true,
        isActive: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
        category: {
          select: { id: true, name: true, slug: true },
        },
        fields: {
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            serviceId: true,
            key: true,
            label: true,
            type: true,
            required: true,
            sortOrder: true,
            config: true,
            isActive: true,
          },
        },
        requests: {
          take: 10,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            reference: true,
            status: true,
            customerName: true,
            customerPhone: true,
            createdAt: true,
          },
        },
        _count: {
          select: {
            requests: true,
            fields: true,
          },
        },
      },
    });

    if (!service) {
      return NextResponse.json(fail("NOT_FOUND", "Service not found"), {
        status: 404,
      });
    }

    return NextResponse.json(ok(service));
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

    const existing = await prisma.service.findUnique({
      where: { id },
      select: { id: true, gstEnabled: true },
    });
    if (!existing) {
      return NextResponse.json(fail("NOT_FOUND", "Service not found"), {
        status: 404,
      });
    }

    const tierRaw =
      typeof body?.tier === "string" ? body.tier.trim().toUpperCase() : undefined;
    const tier =
      tierRaw && Object.values(ServiceTier).includes(tierRaw as ServiceTier)
        ? (tierRaw as ServiceTier)
        : undefined;

    const execRaw =
      typeof body?.executionType === "string"
        ? body.executionType.trim().toUpperCase()
        : undefined;
    const executionType =
      execRaw && Object.values(ExecutionType).includes(execRaw as ExecutionType)
        ? (execRaw as ExecutionType)
        : undefined;

    const colRaw =
      typeof body?.collectionType === "string"
        ? body.collectionType.trim().toUpperCase()
        : undefined;
    const collectionType =
      colRaw &&
      Object.values(CollectionType).includes(colRaw as CollectionType)
        ? (colRaw as CollectionType)
        : undefined;

    const gstEnabled =
      typeof body?.gstEnabled === "boolean"
        ? body.gstEnabled
        : existing.gstEnabled;

    const updated = await prisma.service.update({
      where: { id },
      data: {
        ...(typeof body?.name === "string" && body.name.trim()
          ? { name: body.name.trim() }
          : {}),
        ...(body?.description !== undefined
          ? {
              description: body.description ? String(body.description).trim() : null,
            }
          : {}),
        ...(typeof body?.categoryId === "string" && body.categoryId.trim()
          ? { categoryId: body.categoryId.trim() }
          : {}),
        ...(body?.shortDescription !== undefined
          ? {
              shortDescription: body.shortDescription
                ? String(body.shortDescription).trim()
                : null,
            }
          : {}),
        ...(tier ? { tier } : {}),
        ...(executionType ? { executionType } : {}),
        ...(collectionType ? { collectionType } : {}),
        ...(body?.visitFee !== undefined
          ? { visitFee: parseOptionalDecimal(body.visitFee) }
          : {}),
        ...(body?.cancellationFee !== undefined
          ? { cancellationFee: parseOptionalDecimal(body.cancellationFee) }
          : {}),
        ...(body?.basePrice !== undefined
          ? { basePrice: parseOptionalDecimal(body.basePrice) }
          : {}),
        gstEnabled,
        ...(body?.gstRate !== undefined
          ? { gstRate: parseOptionalDecimal(body.gstRate) }
          : {}),
        ...(typeof body?.isTrending === "boolean"
          ? { isTrending: body.isTrending }
          : {}),
        ...(body?.trendingPriority !== undefined &&
        Number.isFinite(Number(body.trendingPriority))
          ? { trendingPriority: Number(body.trendingPriority) }
          : {}),
        ...(body?.seasonTag !== undefined
          ? {
              seasonTag: body.seasonTag
                ? String(body.seasonTag).trim().toUpperCase()
                : null,
            }
          : {}),
        ...(typeof body?.isActive === "boolean"
          ? { isActive: body.isActive }
          : {}),
        ...(body?.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))
          ? { sortOrder: Number(body.sortOrder) }
          : {}),
      },
      select: {
        id: true,
        slug: true,
        name: true,
        tier: true,
        executionType: true,
        collectionType: true,
        visitFee: true,
        cancellationFee: true,
        basePrice: true,
        gstEnabled: true,
        gstRate: true,
        isTrending: true,
        trendingPriority: true,
        seasonTag: true,
        isActive: true,
        sortOrder: true,
        updatedAt: true,
      },
    });

    return NextResponse.json(ok(updated, "Service updated"));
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
    const existing = await prisma.service.findUnique({
      where: { id },
      select: {
        id: true,
        _count: { select: { requests: true } },
      },
    });

    if (!existing) {
      return NextResponse.json(fail("NOT_FOUND", "Service not found"), {
        status: 404,
      });
    }

    if (existing._count.requests > 0) {
      return NextResponse.json(
        fail(
          "CONFLICT",
          "Cannot delete service with existing requests. Deactivate it instead."
        ),
        { status: 409 }
      );
    }

    await prisma.service.delete({ where: { id } });
    return NextResponse.json(ok({ id }, "Service deleted"));
  } catch (error) {
    return handleApiError(error);
  }
}