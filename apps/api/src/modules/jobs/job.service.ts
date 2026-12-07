import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import {
  createJobSchema,
  assignJobSchema,
  updateJobStatusSchema,
} from "@/modules/jobs/job.schema";
import { JobStatus, RequestStatus, UserRole } from "@1nest/db";

const allowedWorkerTransitions: Record<JobStatus, JobStatus[]> = {
  UNASSIGNED: [],
  ASSIGNED: ["ON_THE_WAY", "CANCELLED"],
  ON_THE_WAY: ["ARRIVED", "CANCELLED"],
  ARRIVED: ["IN_PROGRESS", "CANCELLED"],
  IN_PROGRESS: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

async function generateJobNumber(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    const time = Date.now().toString(36).slice(-4).toUpperCase();
    const jobNumber = `JOB-${time}${random}`;

    const existing = await prisma.job.findUnique({
      where: { jobNumber },
    });

    if (!existing) {
      return jobNumber;
    }
  }

  throw new AppError("JOB_NUMBER_GENERATION_FAILED", 500);
}

async function assertNoActiveJob(requestId: string) {
  const activeJob = await prisma.job.findFirst({
    where: {
      requestId,
      status: {
        notIn: [JobStatus.CANCELLED],
      },
    },
  });

  if (activeJob) {
    throw new AppError("ACTIVE_JOB_EXISTS", 400, {
      jobId: activeJob.id,
      status: activeJob.status,
    });
  }
}

export async function createJob(body: unknown) {
  const input = createJobSchema.parse(body);

  const request = await prisma.serviceRequest.findUnique({
    where: { id: input.requestId },
  });

  if (!request) {
    throw new AppError("REQUEST_NOT_FOUND", 404);
  }

  if (
    request.status === RequestStatus.CLOSED ||
    request.status === RequestStatus.CANCELLED
  ) {
    throw new AppError("REQUEST_CLOSED", 400);
  }

  await assertNoActiveJob(request.id);

  let worker = null;

  if (input.workerId) {
    worker = await prisma.user.findFirst({
      where: {
        id: input.workerId,
        role: UserRole.WORKER,
      },
    });

    if (!worker) {
      throw new AppError("WORKER_NOT_FOUND", 404);
    }
  }

  const jobNumber = await generateJobNumber();

  const job = await prisma.$transaction(async (tx) => {
    const created = await tx.job.create({
      data: {
        jobNumber,
        requestId: request.id,
        workerId: worker?.id ?? null,
        status: worker ? JobStatus.ASSIGNED : JobStatus.UNASSIGNED,
        scheduledAt: input.scheduledAt ?? null,
        notes: input.notes ?? null,
      },
    });

    await tx.jobStatusHistory.create({
      data: {
        jobId: created.id,
        fromStatus: null,
        toStatus: created.status,
        note: worker
          ? `Job assigned to ${worker.name ?? worker.phone}`
          : "Job created",
      },
    });

    return created;
  });

  return job;
}

export async function getAdminJobs(requestId?: string) {
  return prisma.job.findMany({
    where: requestId ? { requestId } : {},
    include: {
      request: {
        select: {
          id: true,
          reference: true,
          customerName: true,
          customerPhone: true,
          service: {
            select: {
              name: true,
            },
          },
        },
      },
      worker: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getAdminJobById(id: string) {
  const job = await prisma.job.findUnique({
    where: { id },
    include: {
      request: {
        select: {
          id: true,
          reference: true,
          status: true,
          customerName: true,
          customerPhone: true,
          customerAddress: true,
          service: {
            select: {
              name: true,
            },
          },
        },
      },
      worker: {
        select: {
          id: true,
          name: true,
          phone: true,
        },
      },
      history: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!job) {
    throw new AppError("JOB_NOT_FOUND", 404);
  }

  return job;
}

export async function assignJob(id: string, body: unknown) {
  const input = assignJobSchema.parse(body);

  const job = await prisma.job.findUnique({
    where: { id },
  });

  if (!job) {
    throw new AppError("JOB_NOT_FOUND", 404);
  }

  if (
    job.status === JobStatus.COMPLETED ||
    job.status === JobStatus.CANCELLED
  ) {
    throw new AppError("JOB_FINALIZED", 400);
  }

  const worker = await prisma.user.findFirst({
    where: {
      id: input.workerId,
      role: UserRole.WORKER,
    },
  });

  if (!worker) {
    throw new AppError("WORKER_NOT_FOUND", 404);
  }

  const updated = await prisma.$transaction(async (tx) => {
    const updatedJob = await tx.job.update({
      where: { id },
      data: {
        workerId: worker.id,
        status: JobStatus.ASSIGNED,
      },
    });

    await tx.jobStatusHistory.create({
      data: {
        jobId: id,
        fromStatus: job.status,
        toStatus: JobStatus.ASSIGNED,
        note: `Assigned to ${worker.name ?? worker.phone}`,
      },
    });

    return updatedJob;
  });

  return updated;
}

export async function getWorkerJobs(userId: string) {
  return prisma.job.findMany({
    where: { workerId: userId },
    include: {
      request: {
        select: {
          id: true,
          reference: true,
          customerName: true,
          customerPhone: true,
          customerAddress: true,
          service: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getWorkerJobById(id: string, userId: string) {
  const job = await prisma.job.findFirst({
    where: {
      id,
      workerId: userId,
    },
    include: {
      request: {
        select: {
          id: true,
          reference: true,
          customerName: true,
          customerPhone: true,
          customerAddress: true,
          notes: true,
          service: {
            select: {
              name: true,
            },
          },
        },
      },
      history: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!job) {
    throw new AppError("JOB_NOT_FOUND", 404);
  }

  return job;
}

export async function updateWorkerJobStatus(
  id: string,
  userId: string,
  body: unknown
) {
  const input = updateJobStatusSchema.parse(body);

  const job = await prisma.job.findFirst({
    where: {
      id,
      workerId: userId,
    },
    include: {
      request: true,
    },
  });

  if (!job) {
    throw new AppError("JOB_NOT_FOUND", 404);
  }

  const allowed = allowedWorkerTransitions[job.status] ?? [];

  if (!allowed.includes(input.status as JobStatus)) {
    throw new AppError("INVALID_JOB_STATUS_TRANSITION", 400, {
      from: job.status,
      to: input.status,
    });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const data: Record<string, unknown> = {
      status: input.status,
    };

    if (input.status === JobStatus.ON_THE_WAY) {
      data.startedAt = new Date();
    }

    if (input.status === JobStatus.ARRIVED) {
      data.arrivedAt = new Date();
    }

    if (input.status === JobStatus.COMPLETED) {
      data.completedAt = new Date();
    }

    if (input.status === JobStatus.CANCELLED) {
      data.cancellationReason = input.cancellationReason ?? input.note ?? null;
    }

    const updatedJob = await tx.job.update({
      where: { id },
      data,
    });

    await tx.jobStatusHistory.create({
      data: {
        jobId: id,
        fromStatus: job.status,
        toStatus: input.status as JobStatus,
        note: input.note ?? null,
      },
    });

    if (
      input.status === JobStatus.COMPLETED &&
      job.request.status === RequestStatus.WORK_IN_PROGRESS
    ) {
      await tx.serviceRequest.update({
        where: { id: job.requestId },
        data: { status: RequestStatus.COMPLETED },
      });

      await tx.requestStatusHistory.create({
        data: {
          requestId: job.requestId,
          fromStatus: RequestStatus.WORK_IN_PROGRESS,
          toStatus: RequestStatus.COMPLETED,
          note: `Job ${job.jobNumber} completed`,
        },
      });
    }

    return updatedJob;
  });

  return updated;
}