import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import {
  createEstimateSchema,
  rejectEstimateSchema,
} from "@/modules/estimates/estimate.schema";
import { calculateEstimate } from "@/modules/estimates/estimate-calculation";
import { notifyEstimateApproved } from "@/modules/notifications/notification.service";
import { EstimateStatus, RequestStatus } from "@1nest/db";

async function generateEstimateNumber(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    const time = Date.now().toString(36).slice(-4).toUpperCase();
    const estimateNumber = `EST-${time}${random}`;

    const existing = await prisma.estimate.findUnique({
      where: { estimateNumber },
    });

    if (!existing) {
      return estimateNumber;
    }
  }

  throw new AppError("ESTIMATE_NUMBER_GENERATION_FAILED", 500);
}

async function assertRequestExistsForEstimate(requestId: string) {
  const request = await prisma.serviceRequest.findUnique({
    where: { id: requestId },
  });

  if (!request) {
    throw new AppError("REQUEST_NOT_FOUND", 404);
  }

  if (
    request.status === RequestStatus.CLOSED ||
    request.status === RequestStatus.CANCELLED
  ) {
    throw new AppError("REQUEST_CLOSED", 400, {
      message: "Cannot create estimate for closed or cancelled request",
    });
  }

  return request;
}

async function assertNoActiveEstimate(requestId: string) {
  const activeEstimate = await prisma.estimate.findFirst({
    where: {
      requestId,
      status: {
        in: [EstimateStatus.DRAFT, EstimateStatus.SENT],
      },
    },
  });

  if (activeEstimate) {
    throw new AppError("ACTIVE_ESTIMATE_EXISTS", 400, {
      estimateId: activeEstimate.id,
      status: activeEstimate.status,
    });
  }
}

export async function createEstimate(body: unknown) {
  const input = createEstimateSchema.parse(body);

  await assertRequestExistsForEstimate(input.requestId);
  await assertNoActiveEstimate(input.requestId);

  const calculated = calculateEstimate(input);
  const estimateNumber = await generateEstimateNumber();

  const estimate = await prisma.estimate.create({
    data: {
      estimateNumber,
      requestId: input.requestId,
      status: EstimateStatus.DRAFT,
      subtotal: calculated.subtotal,
      discountAmount: calculated.discountAmount,
      taxRate: calculated.taxRate,
      taxAmount: calculated.taxAmount,
      totalAmount: calculated.totalAmount,
      customerNote: input.customerNote || null,
      adminNote: input.adminNote || null,
      validUntil: input.validUntil ?? null,
      items: {
        create: calculated.items,
      },
    },
    include: {
      items: {
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  return estimate;
}

export async function getAdminEstimates(requestId?: string) {
  return prisma.estimate.findMany({
    where: requestId ? { requestId } : {},
    include: {
      request: {
        select: {
          id: true,
          reference: true,
          customerName: true,
          customerPhone: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getAdminEstimateById(id: string) {
  const estimate = await prisma.estimate.findUnique({
    where: { id },
    include: {
      items: {
        orderBy: { sortOrder: "asc" },
      },
      request: {
        select: {
          id: true,
          reference: true,
          status: true,
          customerName: true,
          customerPhone: true,
          service: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  if (!estimate) {
    throw new AppError("ESTIMATE_NOT_FOUND", 404);
  }

  return estimate;
}

async function updateRequestStatusWithHistory(
  requestId: string,
  status: RequestStatus,
  note: string
) {
  const request = await prisma.serviceRequest.findUnique({
    where: { id: requestId },
  });

  if (!request) {
    throw new AppError("REQUEST_NOT_FOUND", 404);
  }

  await prisma.$transaction([
    prisma.serviceRequest.update({
      where: { id: requestId },
      data: { status },
    }),
    prisma.requestStatusHistory.create({
      data: {
        requestId,
        fromStatus: request.status,
        toStatus: status,
        note,
      },
    }),
  ]);
}

export async function sendEstimate(id: string) {
  const estimate = await prisma.estimate.findUnique({
    where: { id },
    include: { request: true },
  });

  if (!estimate) {
    throw new AppError("ESTIMATE_NOT_FOUND", 404);
  }

  if (estimate.status !== EstimateStatus.DRAFT) {
    throw new AppError("ESTIMATE_NOT_DRAFT", 400);
  }

  const updatedEstimate = await prisma.estimate.update({
    where: { id },
    data: {
      status: EstimateStatus.SENT,
      sentAt: new Date(),
    },
  });

  await updateRequestStatusWithHistory(
    estimate.requestId,
    RequestStatus.ESTIMATE_SENT,
    `Estimate ${estimate.estimateNumber} sent`
  );

  return updatedEstimate;
}

export async function cancelEstimate(id: string) {
  const estimate = await prisma.estimate.findUnique({
    where: { id },
  });

  if (!estimate) {
    throw new AppError("ESTIMATE_NOT_FOUND", 404);
  }

  if (
    estimate.status === EstimateStatus.APPROVED ||
    estimate.status === EstimateStatus.REJECTED
  ) {
    throw new AppError("ESTIMATE_ALREADY_FINALIZED", 400);
  }

  return prisma.estimate.update({
    where: { id },
    data: {
      status: EstimateStatus.CANCELLED,
    },
  });
}

export async function getCustomerEstimates(userId: string) {
  return prisma.estimate.findMany({
    where: {
      request: {
        userId,
      },
    },
    include: {
      request: {
        select: {
          id: true,
          reference: true,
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

export async function getCustomerEstimateById(id: string, userId: string) {
  const estimate = await prisma.estimate.findFirst({
    where: {
      id,
      request: {
        userId,
      },
    },
    include: {
      items: {
        orderBy: { sortOrder: "asc" },
      },
      request: {
        select: {
          id: true,
          reference: true,
          status: true,
          service: {
            select: {
              name: true,
            },
          },
        },
      },
    },
  });

  if (!estimate) {
    throw new AppError("ESTIMATE_NOT_FOUND", 404);
  }

  return estimate;
}

export async function approveEstimate(id: string, userId: string) {
  const estimate = await prisma.estimate.findFirst({
    where: {
      id,
      request: {
        userId,
      },
    },
    include: {
      request: true,
    },
  });

  if (!estimate) {
    throw new AppError("ESTIMATE_NOT_FOUND", 404);
  }

  if (estimate.status !== EstimateStatus.SENT) {
    throw new AppError("ESTIMATE_NOT_SENT", 400);
  }

  if (estimate.validUntil && estimate.validUntil < new Date()) {
    await prisma.estimate.update({
      where: { id },
      data: { status: EstimateStatus.EXPIRED },
    });

    throw new AppError("ESTIMATE_EXPIRED", 400);
  }

  const updatedEstimate = await prisma.estimate.update({
    where: { id },
    data: {
      status: EstimateStatus.APPROVED,
      approvedAt: new Date(),
    },
  });

  await updateRequestStatusWithHistory(
    estimate.requestId,
    RequestStatus.ESTIMATE_APPROVED,
    `Estimate ${estimate.estimateNumber} approved by customer`
  );

  void notifyEstimateApproved({
    reference: estimate.request.reference,
    estimateNumber: estimate.estimateNumber,
    totalAmount: String(estimate.totalAmount),
    requestId: estimate.requestId,
  });

  return updatedEstimate;
}

export async function rejectEstimate(
  id: string,
  userId: string,
  body: unknown
) {
  const input = rejectEstimateSchema.parse(body);

  const estimate = await prisma.estimate.findFirst({
    where: {
      id,
      request: {
        userId,
      },
    },
    include: {
      request: true,
    },
  });

  if (!estimate) {
    throw new AppError("ESTIMATE_NOT_FOUND", 404);
  }

  if (estimate.status !== EstimateStatus.SENT) {
    throw new AppError("ESTIMATE_NOT_SENT", 400);
  }

  const updatedEstimate = await prisma.estimate.update({
    where: { id },
    data: {
      status: EstimateStatus.REJECTED,
      rejectedAt: new Date(),
      rejectionReason: input.reason || null,
    },
  });

  await updateRequestStatusWithHistory(
    estimate.requestId,
    RequestStatus.ESTIMATE_REJECTED,
    `Estimate ${estimate.estimateNumber} rejected by customer`
  );

  return updatedEstimate;
}
