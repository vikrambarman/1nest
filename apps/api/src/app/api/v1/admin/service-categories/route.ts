import { NextResponse } from "next/server";
import { ok, fail } from "@/lib/api-response";
import { hasAdminAccess } from "@/lib/admin-key";
import { handleApiError } from "@/lib/error-handler";
import { prisma } from "@1nest/db";

export const dynamic = "force-dynamic";

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export async function GET(request: Request) {
  try {
    if (!hasAdminAccess(request)) {
      return NextResponse.json(
        fail("UNAUTHORIZED", "Admin access denied"),
        { status: 401 }
      );
    }

    const categories = await prisma.serviceCategory.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        icon: true,
        sortOrder: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        _count: {
          select: { services: true },
        },
      },
    });

    return NextResponse.json(ok(categories));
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
    const name = String(body?.name ?? "").trim();
    const rawSlug = String(body?.slug ?? "").trim();
    const slug = slugify(rawSlug || name);
    const description =
      typeof body?.description === "string" && body.description.trim()
        ? body.description.trim()
        : null;
    const icon =
      typeof body?.icon === "string" && body.icon.trim()
        ? body.icon.trim()
        : null;
    const sortOrder = Number.isFinite(Number(body?.sortOrder))
      ? Number(body.sortOrder)
      : 0;
    const isActive =
      typeof body?.isActive === "boolean" ? body.isActive : true;

    if (!name) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Category name is required"),
        { status: 400 }
      );
    }
    if (!slug) {
      return NextResponse.json(
        fail("VALIDATION_ERROR", "Valid category slug is required"),
        { status: 400 }
      );
    }

    const existingSlug = await prisma.serviceCategory.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (existingSlug) {
      return NextResponse.json(
        fail("CONFLICT", "Category slug already exists"),
        { status: 409 }
      );
    }

    const created = await prisma.serviceCategory.create({
      data: {
        name,
        slug,
        description,
        icon,
        sortOrder,
        isActive,
      },
      select: {
        id: true,
        slug: true,
        name: true,
        description: true,
        icon: true,
        sortOrder: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json(ok(created, "Service category created"), {
      status: 201,
    });
  } catch (error) {
    return handleApiError(error);
  }
}