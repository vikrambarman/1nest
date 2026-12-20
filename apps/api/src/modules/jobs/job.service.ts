import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import {
  createJobSchema,
  assignJobSchema,
  updateJobStatusSchema,
} from "@/modules/jobs/job.schema";
import { getMapProvider } from "@/modules/geo/map-provider";
import {
  notifyJobAssigned,
  notifyJobStatusChanged,
} from "@/modules/notifications/notification.service";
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

const JOB_TO_REQUEST_STATUS: Partial<Record<JobStatus, RequestStatus>> = {
  [JobStatus.ON_THE_WAY]: RequestStatus.WORK_IN_PROGRESS,
  [JobStatus.ARRIVED]: RequestStatus.WORK_IN_PROGRESS,
  [JobStatus.IN_PROGRESS]: RequestStatus.WORK_IN_PROGRESS,
  [JobStatus.COMPLETED]: RequestStatus.COMPLETED,
  [JobStatus.CANCELLED]: RequestStatus.CANCELLED,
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
  const initialStatus = worker ? JobStatus.ASSIGNED : JobStatus.UNASSIGNED;

  const job = await prisma.$transaction(async (tx) => {
    const created = await tx.job.create({
      data: {
        jobNumber,
        requestId: request.id,
        workerId: worker?.id ?? null,
        status: initialStatus,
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

  if (worker) {
    void notifyJobAssigned({
      workerId: worker.id,
      workerEmail: worker.email,
      workerPhone: worker.phone,
      jobNumber: job.jobNumber,
      reference: request.reference,
    });
  }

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
    include: {
      request: { select: { reference: true } },
    },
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

  void notifyJobAssigned({
    workerId: worker.id,
    workerEmail: worker.email,
    workerPhone: worker.phone,
    jobNumber: updated.jobNumber,
    reference: job.request.reference,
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
          customerLat: true,
          customerLng: true,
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

  const navigationUrl = getMapProvider().getDirectionsUrl({
    destinationLat: job.request.customerLat,
    destinationLng: job.request.customerLng,
    destinationAddress: job.request.customerAddress,
    originLat: job.currentLat,
    originLng: job.currentLng,
  });

  return {
    ...job,
    navigationUrl,
  };
}

export async function updateAdminJob(id: string, body: unknown) {
  const input = updateJobStatusSchema.parse(body);

  const existingJob = await prisma.job.findUnique({
    where: { id },
    include: {
      request: true,
    },
  });

  if (!existingJob) {
    throw new AppError("JOB_NOT_FOUND", 404);
  }

  const nextStatus = input.status as JobStatus;
  const statusChanged = existingJob.status !== nextStatus;

  const updated = await prisma.$transaction(async (tx) => {
    const data: Record<string, unknown> = {
      status: nextStatus,
    };

    if (input.note !== undefined) {
      data.notes = input.note;
    }

    if (nextStatus === JobStatus.ON_THE_WAY && !existingJob.startedAt) {
      data.startedAt = new Date();
    }

    if (nextStatus === JobStatus.ARRIVED && !existingJob.arrivedAt) {
      data.arrivedAt = new Date();
    }

    if (nextStatus === JobStatus.COMPLETED) {
      data.completedAt = existingJob.completedAt ?? new Date();
      data.locationSharingEnabled = false;
    }

    if (nextStatus === JobStatus.CANCELLED) {
      data.cancellationReason =
        input.cancellationReason ??
        input.note ??
        existingJob.cancellationReason ??
        null;
      data.locationSharingEnabled = false;
    }

    const updatedJob = await tx.job.update({
      where: { id },
      data,
    });

    if (statusChanged || input.note) {
      await tx.jobStatusHistory.create({
        data: {
          jobId: id,
          fromStatus: existingJob.status,
          toStatus: nextStatus,
          note:
            input.note ??
            (statusChanged
              ? `Status updated by admin from ${existingJob.status} to ${nextStatus}`
              : "Job notes updated by admin"),
        },
      });
    }

    const mappedRequestStatus = JOB_TO_REQUEST_STATUS[nextStatus];
    if (
      statusChanged &&
      mappedRequestStatus &&
      existingJob.request &&
      existingJob.request.status !== mappedRequestStatus &&
      existingJob.request.status !== RequestStatus.CLOSED
    ) {
      await tx.serviceRequest.update({
        where: { id: existingJob.requestId },
        data: { status: mappedRequestStatus },
      });

      await tx.requestStatusHistory.create({
        data: {
          requestId: existingJob.requestId,
          fromStatus: existingJob.request.status,
          toStatus: mappedRequestStatus,
          note:
            input.note ??
            `Job ${existingJob.jobNumber} status updated via admin to ${nextStatus}`,
        },
      });
    }

    return updatedJob;
  });

  if (statusChanged && existingJob.request) {
    void notifyJobStatusChanged({
      userId: existingJob.request.userId,
      customerEmail: existingJob.request.customerEmail,
      jobNumber: updated.jobNumber,
      reference: existingJob.request.reference,
      status: nextStatus,
    });
  }

  return updated;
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

  const nextJobStatus = input.status as JobStatus;
  const allowed = allowedWorkerTransitions[job.status] ?? [];

  if (!allowed.includes(nextJobStatus)) {
    throw new AppError("INVALID_JOB_STATUS_TRANSITION", 400, {
      from: job.status,
      to: input.status,
    });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const data: Record<string, unknown> = {
      status: nextJobStatus,
    };

    if (nextJobStatus === JobStatus.ON_THE_WAY) {
      data.startedAt = new Date();
    }

    if (nextJobStatus === JobStatus.ARRIVED) {
      data.arrivedAt = new Date();
    }

    if (nextJobStatus === JobStatus.COMPLETED) {
      data.completedAt = new Date();
      data.locationSharingEnabled = false;
    }

    if (nextJobStatus === JobStatus.CANCELLED) {
      data.cancellationReason = input.cancellationReason ?? input.note ?? null;
      data.locationSharingEnabled = false;
    }

    const updatedJob = await tx.job.update({
      where: { id },
      data,
    });

    await tx.jobStatusHistory.create({
      data: {
        jobId: id,
        fromStatus: job.status,
        toStatus: nextJobStatus,
        note: input.note ?? null,
      },
    });

    const mappedRequestStatus = JOB_TO_REQUEST_STATUS[nextJobStatus];
    const prevRequestStatus = job.request.status;

    if (
      mappedRequestStatus &&
      prevRequestStatus !== mappedRequestStatus &&
      prevRequestStatus !== RequestStatus.CLOSED
    ) {
      await tx.serviceRequest.update({
        where: { id: job.requestId },
        data: { status: mappedRequestStatus },
      });

      await tx.requestStatusHistory.create({
        data: {
          requestId: job.requestId,
          fromStatus: prevRequestStatus,
          toStatus: mappedRequestStatus,
          note:
            input.note ??
            `Job ${job.jobNumber} status updated to ${nextJobStatus}`,
        },
      });
    }

    return updatedJob;
  });

  if (job.status !== nextJobStatus) {
    void notifyJobStatusChanged({
      userId: job.request.userId,
      customerEmail: job.request.customerEmail,
      jobNumber: updated.jobNumber,
      reference: job.request.reference,
      status: nextJobStatus,
    });
  }

  return updated;
}
