import { NextResponse } from "next/server";
import { ok } from "@/lib/api-response";
import { handleApiError } from "@/lib/error-handler";
import { prisma, ServiceTier } from "@1nest/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const categorySlug = url.searchParams.get("category")?.trim() ?? "";
    const tierParam = url.searchParams.get("tier")?.trim().toUpperCase() ?? "";
    const seasonParam = url.searchParams.get("season")?.trim().toUpperCase() ?? "";
    const trendingOnly = url.searchParams.get("trending")?.trim() === "true";

    const validTier = Object.values(ServiceTier).includes(
      tierParam as ServiceTier
    )
      ? (tierParam as ServiceTier)
      : undefined;

    const services = await prisma.service.findMany({
      where: {
        isActive: true,
        ...(categorySlug && categorySlug !== "ALL"
          ? {
              category: {
                slug: categorySlug,
                isActive: true,
              },
            }
          : {
              category: {
                isActive: true,
              },
            }),
        ...(validTier ? { tier: validTier } : {}),
        ...(seasonParam && seasonParam !== "ALL" ? { seasonTag: seasonParam } : {}),
        ...(trendingOnly ? { isTrending: true } : {}),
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
        basePrice: true,
        visitFee: true,
        cancellationFee: true,
        gstEnabled: true,
        gstRate: true,
        isTrending: true,
        trendingPriority: true,
        seasonTag: true,
        sortOrder: true,
        category: {
          select: {
            id: true,
            slug: true,
            name: true,
            icon: true,
          },
        },
        fields: {
          where: { isActive: true },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          select: {
            id: true,
            key: true,
            label: true,
            type: true,
            required: true,
            sortOrder: true,
            config: true,
          },
        },
      },
    });

    return NextResponse.json(ok(services));
  } catch (error) {
    return handleApiError(error);
  }
}