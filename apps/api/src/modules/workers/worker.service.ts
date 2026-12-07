import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { createWorkerSchema } from "@/modules/workers/worker.schema";
import { UserRole } from "@1nest/db";

export async function getWorkers() {
  return prisma.user.findMany({
    where: {
      role: UserRole.WORKER,
    },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      phone: true,
      status: true,
      createdAt: true,
    },
  });
}

export async function createWorker(body: unknown) {
  const input = createWorkerSchema.parse(body);

  const existing = await prisma.user.findUnique({
    where: { phone: input.phone },
  });

  if (existing) {
    if (existing.role === UserRole.WORKER) {
      return existing;
    }

    throw new AppError("USER_ALREADY_EXISTS", 400, {
      message:
        "This phone number already exists as a different role. Use a different number or update user role manually.",
    });
  }

  return prisma.user.create({
    data: {
      phone: input.phone,
      name: input.name,
      role: UserRole.WORKER,
      status: "ACTIVE",
    },
  });
}