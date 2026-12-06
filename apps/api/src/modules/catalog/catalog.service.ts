import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";

export async function getCategories() {
  return prisma.serviceCategory.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      services: {
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: {
          id: true,
          slug: true,
          name: true,
          shortDescription: true,
          tier: true,
          visitFee: true,
        },
      },
    },
  });
}

export async function getServices(categorySlug?: string) {
  return prisma.service.findMany({
    where: {
      isActive: true,
      ...(categorySlug
        ? {
            category: {
              slug: categorySlug,
              isActive: true,
            },
          }
        : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: {
      category: {
        select: {
          slug: true,
          name: true,
        },
      },
    },
  });
}

export async function getServiceBySlug(slug: string) {
  const service = await prisma.service.findFirst({
    where: {
      slug,
      isActive: true,
    },
    include: {
      category: {
        select: {
          slug: true,
          name: true,
        },
      },
      fields: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!service) {
    throw new AppError("SERVICE_NOT_FOUND", 404);
  }

  return service;
}