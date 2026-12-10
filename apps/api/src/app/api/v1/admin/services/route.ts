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

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseOptionalDecimal(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) && num >= 0 ? Number(num.toFixed(2)) : null;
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
    const tierParam = url.searchParams.get("tier")?.trim().toUpperCase() ?? "";
    const categoryId = url.searchParams.get("categoryId")?.trim() ?? "";
    const seasonParam = url.searchParams.get("season")?.trim().toUpperCase() ?? "";
    const trendingOnly = url.searchParams.get("trending")?.trim() === "true";

    const validTier = Object.values(ServiceTier).includes(
      tierParam as ServiceTier
    )
      ? (tierParam as ServiceTier)
      : undefined;

    const services = await prisma.service.findMany({
      where: {
        ...(validTier ? { tier: validTier } : {}),
        ...(categoryId && categoryId !== "ALL" ? { categoryId } : {}),
        ...(seasonParam && seasonParam !== "ALL" ? { seasonTag: seasonParam } : {}),
        ...(trendingOnly ? { isTrending: true } : {}),
        ...(search
          ? {
              OR: [
                { name: { contains: search, mode: "insensitive" } },
                { slug: { contains: search, mode: "insensitive" } },
                { shortDescription: { contains: search, mode: "insensitive" } },
                { seasonTag: { contains: search, mode: "insensitive" } },
                {
                  category: {
                    name: { contains: search, mode: "insensitive" },
                  },
                },
              ],
            }
          : {}),
      },
      orderBy: [
        { isTrending: "desc" },
        { trendingPriority: "desc" },
        { sortOrder: "asc" },
        { name: "asc" },
      ],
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
          select: {
            id: true,
            name: true,
            slug: true,
          },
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
            isActive: true,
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

    return NextResponse.json(ok(services));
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
    const categoryId = String(body?.categoryId ?? "").trim();
    const name = String(body?.name ?? "").trim();
    const rawSlug = String(body?.slug ?? "").trim();
    const slug = slugify(rawSlug || name);

    const tierRaw = String(body?.tier ?? "TIER1").trim().toUpperCase();
    const tier = Object.values(ServiceTier).includes(tierRaw as ServiceTier)
      ? (tierRaw as ServiceTier)
      : ServiceTier.TIER1;

    const execRaw = String(body?.executionType ?? "IN_HOUSE")
      .trim()
      .toUpperCase();
    const executionType = Object.values(ExecutionType).includes(
      execRaw as ExecutionType
    )
      ? (execRaw as ExecutionType)
      : ExecutionType.IN_HOUSE;

    const colRaw = String(body?.collectionType ?? "COMPANY_COLLECTS")
      .trim()
      .toUpperCase();
    const collectionType = Object.values(CollectionType).includes(
      colRaw as CollectionType
    )
      ? (colRaw as CollectionType)
      : CollectionType.COMPANY_COLLECTS;

    if (!categoryId) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Category is required"),
        { status: 400 }
      );
    }
    if (!name) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Service name is required"),
        { status: 400 }
      );
    }
    if (!slug) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Valid service slug is required"),
        { status: 400 }
      );
    }

    const category = await prisma.serviceCategory.findUnique({
      where: { id: categoryId },
      select: { id: true },
    });
    if (!category) {
      return NextResponse.json(
        fail("NOT_FOUND", "Selected category not found"),
        { status: 404 }
      );
    }

    const duplicateSlug = await prisma.service.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (duplicateSlug) {
      return NextResponse.json(
        fail("CONFLICT", "Service slug already exists"),
        { status: 409 }
      );
    }

    const gstEnabled = Boolean(body?.gstEnabled);
    const gstRate = gstEnabled
      ? parseOptionalDecimal(body?.gstRate ?? 18) ?? 18
      : parseOptionalDecimal(body?.gstRate);

    const isTrending = Boolean(body?.isTrending);
    const trendingPriority = Number.isFinite(Number(body?.trendingPriority))
      ? Number(body.trendingPriority)
      : 0;
    const seasonTag =
      typeof body?.seasonTag === "string" && body.seasonTag.trim()
        ? body.seasonTag.trim().toUpperCase()
        : null;

    const created = await prisma.service.create({
      data: {
        categoryId,
        name,
        slug,
        shortDescription:
          typeof body?.shortDescription === "string" && body.shortDescription.trim()
            ? body.shortDescription.trim()
            : null,
        description:
          typeof body?.description === "string" && body.description.trim()
            ? body.description.trim()
            : null,
        tier,
        executionType,
        collectionType,
        visitFee: parseOptionalDecimal(body?.visitFee),
        cancellationFee: parseOptionalDecimal(body?.cancellationFee),
        basePrice: parseOptionalDecimal(body?.basePrice),
        gstEnabled,
        gstRate,
        isTrending,
        trendingPriority,
        seasonTag,
        isActive: typeof body?.isActive === "boolean" ? body.isActive : true,
        sortOrder: Number.isFinite(Number(body?.sortOrder))
          ? Number(body.sortOrder)
          : 0,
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
        createdAt: true,
        category: {
          select: { id: true, name: true },
        },
        fields: true,
      },
    });

    return NextResponse.json(ok(created, "Service created"), { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}