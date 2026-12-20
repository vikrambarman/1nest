import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { createRequestSchema } from "@/modules/requests/request.schema";
import { buildFormDataSchema } from "@/modules/requests/dynamic-form";
import { notifyNewRequest } from "@/modules/notifications/notification.service";
import {
  PaymentMethod,
  PaymentPurpose,
  PaymentStatus,
  Prisma,
  RequestStatus,
  ServiceTier,
} from "@1nest/db";

async function generateRequestReference(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    const time = Date.now().toString(36).slice(-4).toUpperCase();
    const reference = `1N-${time}${random}`;

    const existing = await prisma.serviceRequest.findUnique({
      where: { reference },
    });

    if (!existing) {
      return reference;
    }
  }

  throw new AppError("REFERENCE_GENERATION_FAILED", 500);
}

async function generatePaymentNumber(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    const time = Date.now().toString(36).slice(-4).toUpperCase();
    const paymentNumber = `PAY-${time}${random}`;

    const existing = await prisma.payment.findUnique({
      where: { paymentNumber },
    });

    if (!existing) {
      return paymentNumber;
    }
  }

  throw new AppError("PAYMENT_NUMBER_GENERATION_FAILED", 500);
}

export async function createServiceRequest(
  body: unknown,
  authUser?: { id: string; phone: string; name: string | null }
) {
  const input = createRequestSchema.parse(body);

  const customerPhone = authUser ? authUser.phone : input.customer.phone;
  const customerName = authUser?.name ?? input.customer.name;

  const service = await prisma.service.findFirst({
    where: {
      slug: input.serviceSlug,
      isActive: true,
    },
    include: {
      fields: {
        where: { isActive: true },
        orderBy: { sortOrder: "asc" },
      },
    },
  });

  if (!service) {
    throw new AppError("SERVICE_NOT_FOUND", 404);
  }

  const formDataSchema = buildFormDataSchema(service.fields);
  const parsedFormData = formDataSchema.parse(input.formData ?? {});

  let resolvedAddress = input.customer.address || null;
  let resolvedLat = input.customer.lat ?? null;
  let resolvedLng = input.customer.lng ?? null;
  let resolvedSavedAddressId: string | null = null;

  if (authUser?.id && input.customer.savedAddressId) {
    const saved = await prisma.savedAddress.findFirst({
      where: {
        id: input.customer.savedAddressId,
        userId: authUser.id,
      },
    });
    if (saved) {
      resolvedSavedAddressId = saved.id;
      if (!resolvedAddress) {
        resolvedAddress = [
          saved.addressLine,
          saved.landmark,
          saved.city,
          saved.pincode,
        ]
          .filter(Boolean)
          .join(", ");
      }
      if (resolvedLat === null && saved.lat !== null) resolvedLat = saved.lat;
      if (resolvedLng === null && saved.lng !== null) resolvedLng = saved.lng;
    }
  }

  const isFixedTier1 =
    service.tier === ServiceTier.TIER1 &&
    service.basePrice !== null &&
    Number(service.basePrice) > 0;

  const initialStatus = isFixedTier1
    ? RequestStatus.PAYMENT_PENDING
    : RequestStatus.NEW;

  const reference = await generateRequestReference();
  const paymentNumber = isFixedTier1 ? await generatePaymentNumber() : null;

  const request = await prisma.$transaction(async (tx) => {
    const created = await tx.serviceRequest.create({
      data: {
        reference,
        serviceId: service.id,
        userId: authUser?.id ?? null,
        source: input.source,
        customerName,
        customerPhone,
        customerEmail: input.customer.email || null,
        customerAddress: resolvedAddress,
        customerLat: resolvedLat,
        customerLng: resolvedLng,
        savedAddressId: resolvedSavedAddressId,
        preferredAt: input.customer.preferredAt ?? null,
        notes: input.notes || null,
        formData: parsedFormData as Prisma.InputJsonValue,
        status: initialStatus,
      },
    });

    await tx.requestStatusHistory.create({
      data: {
        requestId: created.id,
        fromStatus: null,
        toStatus: initialStatus,
        note: isFixedTier1
          ? "Fixed-price TIER1 request created; awaiting booking payment"
          : "Request created",
      },
    });

    if (isFixedTier1 && paymentNumber && service.basePrice) {
      await tx.payment.create({
        data: {
          paymentNumber,
          userId: authUser?.id ?? null,
          requestId: created.id,
          purpose: PaymentPurpose.BOOKING,
          method: PaymentMethod.GATEWAY,
          status: PaymentStatus.PENDING,
          amount: service.basePrice,
          note: `Fixed service booking payment for ${service.name}`,
        },
      });
    }

    return created;
  });

  void notifyNewRequest({
    reference: request.reference,
    customerName,
    serviceName: service.name,
    requestId: request.id,
  });

  return {
    id: request.id,
    reference: request.reference,
    status: request.status,
  };
}

const allowedTransitions: Record<RequestStatus, RequestStatus[]> = {
  NEW: [
    RequestStatus.CONTACTED,
    RequestStatus.PAYMENT_PENDING,
    RequestStatus.CANCELLED,
  ],
  CONTACTED: [
    RequestStatus.VISIT_SCHEDULED,
    RequestStatus.ESTIMATE_SENT,
    RequestStatus.PAYMENT_PENDING,
    RequestStatus.CANCELLED,
  ],
  VISIT_SCHEDULED: [
    RequestStatus.VISIT_COMPLETED,
    RequestStatus.CANCELLED,
  ],
  VISIT_COMPLETED: [
    RequestStatus.ESTIMATE_SENT,
    RequestStatus.CANCELLED,
  ],
  ESTIMATE_SENT: [
    RequestStatus.ESTIMATE_APPROVED,
    RequestStatus.ESTIMATE_REJECTED,
    RequestStatus.CANCELLED,
  ],
  ESTIMATE_APPROVED: [
    RequestStatus.WORK_IN_PROGRESS,
    RequestStatus.PAYMENT_PENDING,
    RequestStatus.CANCELLED,
  ],
  ESTIMATE_REJECTED: [
    RequestStatus.CONTACTED,
    RequestStatus.ESTIMATE_SENT,
    RequestStatus.CANCELLED,
  ],
  PAYMENT_PENDING: [
    RequestStatus.WORK_IN_PROGRESS,
    RequestStatus.CLOSED,
    RequestStatus.CANCELLED,
  ],
  WORK_IN_PROGRESS: [
    RequestStatus.COMPLETED,
    RequestStatus.PAYMENT_PENDING,
  ],
  COMPLETED: [RequestStatus.PAYMENT_PENDING, RequestStatus.CLOSED],
  CLOSED: [],
  CANCELLED: [],
};

export async function getAdminRequests(input: { status?: RequestStatus }) {
  return prisma.serviceRequest.findMany({
    where: input.status ? { status: input.status } : {},
    include: {
      service: {
        select: {
          id: true,
          slug: true,
          name: true,
          tier: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getAdminRequestById(id: string) {
  const request = await prisma.serviceRequest.findUnique({
    where: { id },
    include: {
      service: {
        select: {
          id: true,
          slug: true,
          name: true,
          tier: true,
          visitFee: true,
        },
      },
      history: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!request) {
    throw new AppError("REQUEST_NOT_FOUND", 404);
  }

  return request;
}

export async function updateRequestStatus(
  id: string,
  input: { status: RequestStatus; note?: string }
) {
  const existing = await prisma.serviceRequest.findUnique({
    where: { id },
  });

  if (!existing) {
    throw new AppError("REQUEST_NOT_FOUND", 404);
  }

  const allowed = allowedTransitions[existing.status] ?? [];

  if (!allowed.includes(input.status)) {
    throw new AppError("INVALID_STATUS_TRANSITION", 400, {
      from: existing.status,
      to: input.status,
    });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const request = await tx.serviceRequest.update({
      where: { id },
      data: {
        status: input.status,
        adminNotes: input.note ?? existing.adminNotes,
      },
    });

    await tx.requestStatusHistory.create({
      data: {
        requestId: id,
        fromStatus: existing.status,
        toStatus: input.status,
        note: input.note ?? null,
      },
    });

    return request;
  });

  return updated;
}
