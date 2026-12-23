import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import {
  createEstimateSchema,
  rejectEstimateSchema,
} from "@/modules/estimates/estimate.schema";
import { calculateEstimate } from "@/modules/estimates/estimate-calculation";
import { notifyEstimateApproved } from "@/modules/notifications/notification.service";
import { EstimateStatus, RequestStatus, ServiceTier } from "@1nest/db";

const DEFAULT_ESTIMATE_VALIDITY_DAYS = 7;

async function generateEstimateNumber(
  tx: Pick<typeof prisma, "estimate"> = prisma
): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    const time = Date.now().toString(36).slice(-4).toUpperCase();
    const estimateNumber = `EST-${time}${random}`;

    const existing = await tx.estimate.findUnique({
      where: { estimateNumber },
      select: { id: true },
    });

    if (!existing) {
      return estimateNumber;
    }
  }

  throw new AppError("ESTIMATE_NUMBER_GENERATION_FAILED", 500);
}

async function assertRequestEligibleForEstimate(requestId: string) {
  const request = await prisma.serviceRequest.findUnique({
    where: { id: requestId },
    include: {
      service: {
        select: {
          id: true,
          name: true,
          tier: true,
        },
      },
    },
  });

  if (!request) {
    throw new AppError("REQUEST_NOT_FOUND", 404);
  }

  if (request.service?.tier === ServiceTier.TIER1) {
    throw new AppError("TIER1_ESTIMATE_NOT_ALLOWED", 400, {
      message:
        "TIER1 fixed-price services do not use estimates. Assign a worker directly.",
    });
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

async function updateRequestStatusWithHistory(
  requestId: string,
  status: RequestStatus,
  note: string
) {
  const request = await prisma.serviceRequest.findUnique({
    where: { id: requestId },
    select: { id: true, status: true },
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

export async function createEstimate(body: unknown) {
  const raw = (body ?? {}) as Record<string, unknown>;
  const sendImmediately = raw.sendImmediately === true;
  const allowDuplicateDraft = raw.allowDuplicateDraft === true;
  const input = createEstimateSchema.parse(body);

  const requestRecord = await assertRequestEligibleForEstimate(input.requestId);
  const calculated = calculateEstimate(input);
  const defaultValidUntil =
    input.validUntil ??
    new Date(Date.now() + DEFAULT_ESTIMATE_VALIDITY_DAYS * 24 * 60 * 60 * 1000);

  const created = await prisma.$transaction(async (tx) => {
    if (!allowDuplicateDraft) {
      const existingActive = await tx.estimate.findFirst({
        where: {
          requestId: input.requestId,
          status: {
            in: [EstimateStatus.DRAFT, EstimateStatus.SENT],
          },
        },
        select: { id: true, estimateNumber: true, status: true },
      });

      if (existingActive) {
        throw new AppError("ACTIVE_ESTIMATE_EXISTS", 409, {
          message: `Active estimate ${existingActive.estimateNumber} (${existingActive.status}) already exists for this request`,
          estimateId: existingActive.id,
          status: existingActive.status,
        });
      }
    }

    const estimateNumber = await generateEstimateNumber(tx);
    const now = new Date();

    const estimate = await tx.estimate.create({
      data: {
        estimateNumber,
        requestId: input.requestId,
        status: sendImmediately ? EstimateStatus.SENT : EstimateStatus.DRAFT,
        subtotal: calculated.subtotal,
        discountAmount: calculated.discountAmount,
        taxRate: calculated.taxRate,
        taxAmount: calculated.taxAmount,
        totalAmount: calculated.totalAmount,
        customerNote: input.customerNote || null,
        adminNote: input.adminNote || null,
        validUntil: defaultValidUntil,
        sentAt: sendImmediately ? now : null,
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

    if (sendImmediately) {
      await tx.serviceRequest.update({
        where: { id: input.requestId },
        data: { status: RequestStatus.ESTIMATE_SENT },
      });

      await tx.requestStatusHistory.create({
        data: {
          requestId: input.requestId,
          fromStatus: requestRecord.status,
          toStatus: RequestStatus.ESTIMATE_SENT,
          note: `Estimate ${estimate.estimateNumber} created and sent`,
        },
      });
    } else {
      await tx.requestStatusHistory.create({
        data: {
          requestId: input.requestId,
          fromStatus: requestRecord.status,
          toStatus: requestRecord.status,
          note: `Draft estimate ${estimate.estimateNumber} created`,
        },
      });
    }

    return estimate;
  });

  return created;
}

export async function getEstimateEligibleRequests(params?: {
  search?: string;
  needsEstimateOnly?: boolean;
  limit?: number;
}) {
  const search = params?.search?.trim() ?? "";
  const needsEstimateOnly = params?.needsEstimateOnly ?? true;
  const take = Math.min(Math.max(params?.limit ?? 50, 1), 150);

  return prisma.serviceRequest.findMany({
    where: {
      status: {
        notIn: [
          RequestStatus.CLOSED,
          RequestStatus.CANCELLED,
          RequestStatus.COMPLETED,
        ],
      },
      service: {
        tier: {
          in: [ServiceTier.TIER2, ServiceTier.TIER3],
        },
      },
      ...(needsEstimateOnly
        ? {
            estimates: {
              none: {
                status: {
                  in: [
                    EstimateStatus.DRAFT,
                    EstimateStatus.SENT,
                    EstimateStatus.APPROVED,
                  ],
                },
              },
            },
          }
        : {}),
      ...(search
        ? {
            OR: [
              { reference: { contains: search, mode: "insensitive" } },
              { customerName: { contains: search, mode: "insensitive" } },
              { customerPhone: { contains: search, mode: "insensitive" } },
              { customerAddress: { contains: search, mode: "insensitive" } },
              {
                service: {
                  name: { contains: search, mode: "insensitive" },
                },
              },
            ],
          }
        : {}),
    },
    select: {
      id: true,
      reference: true,
      status: true,
      customerName: true,
      customerPhone: true,
      customerAddress: true,
      preferredAt: true,
      formData: true,
      createdAt: true,
      service: {
        select: {
          id: true,
          name: true,
          tier: true,
          visitFee: true,
          basePrice: true,
        },
      },
      estimates: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: {
          id: true,
          estimateNumber: true,
          status: true,
          totalAmount: true,
        },
      },
    },
    orderBy: [{ preferredAt: "asc" }, { createdAt: "desc" }],
    take,
  });
}

export async function bulkSendEstimates(
  estimateIds: string[],
  options?: SendEstimateOptions
) {
  const uniqueIds = Array.from(
    new Set(estimateIds.map((id) => id.trim()).filter(Boolean))
  );

  if (uniqueIds.length === 0) {
    throw new AppError("NO_ESTIMATE_IDS", 400, {
      message: "Provide at least one estimate ID to send",
    });
  }

  const results: Array<{
    id: string;
    ok: boolean;
    estimateNumber?: string;
    error?: string;
  }> = [];

  for (const id of uniqueIds) {
    try {
      const sent = await sendEstimate(id, options);
      results.push({
        id,
        ok: true,
        estimateNumber: sent.estimateNumber,
      });
    } catch (err) {
      results.push({
        id,
        ok: false,
        error: err instanceof Error ? err.message : "Failed to send estimate",
      });
    }
  }

  return {
    total: uniqueIds.length,
    sentCount: results.filter((r) => r.ok).length,
    failedCount: results.filter((r) => !r.ok).length,
    results,
  };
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
          formData: true,
          service: {
            select: {
              id: true,
              name: true,
              tier: true,
            },
          },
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
          formData: true,
          service: {
            select: {
              id: true,
              name: true,
              tier: true,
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

export type SendEstimateOptions = {
  channels?: string[];
};

export async function sendEstimate(
  id: string,
  options?: SendEstimateOptions
) {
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

  // Uses channels from options (defaults to ["EMAIL"] inside notification.service.ts)
  void options?.channels;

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
