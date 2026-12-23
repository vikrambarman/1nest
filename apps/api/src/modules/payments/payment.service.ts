import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { toPaise, paiseToDecimalString } from "@/lib/money";
import { getPaymentGateway } from "@/modules/payments/payment-gateway";
import { notifyPaymentSuccess } from "@/modules/notifications/notification.service";
import {
  customerCreatePaymentSchema,
  verifyRazorpayPaymentSchema,
  adminManualPaymentSchema,
  refundPaymentSchema,
} from "@/modules/payments/payment.schema";
import {
  PaymentMethod,
  PaymentPurpose,
  PaymentStatus,
  RequestStatus,
  EstimateStatus,
} from "@1nest/db";
import { createHmac, timingSafeEqual } from "crypto";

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

async function generateInvoiceNumber(): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const random = Math.random().toString(36).slice(2, 6).toUpperCase();
    const time = Date.now().toString(36).slice(-4).toUpperCase();
    const invoiceNumber = `INV-${time}${random}`;

    const existing = await prisma.invoice.findUnique({
      where: { invoiceNumber },
    });

    if (!existing) {
      return invoiceNumber;
    }
  }

  throw new AppError("INVOICE_NUMBER_GENERATION_FAILED", 500);
}

async function assertNoSuccessfulPayment(filter: {
  requestId?: string;
  estimateId?: string;
  purpose?: PaymentPurpose;
}) {
  const existing = await prisma.payment.findFirst({
    where: {
      status: PaymentStatus.SUCCESS,
      ...(filter.requestId ? { requestId: filter.requestId } : {}),
      ...(filter.estimateId ? { estimateId: filter.estimateId } : {}),
      ...(filter.purpose ? { purpose: filter.purpose } : {}),
    },
  });

  if (existing) {
    throw new AppError("PAYMENT_ALREADY_COMPLETED", 400, {
      paymentId: existing.id,
    });
  }
}

async function emitPaymentSuccessNotification(paymentId: string) {
  const p = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      user: { select: { id: true, email: true, phone: true } },
      request: {
        select: { reference: true, customerEmail: true, customerPhone: true },
      },
    },
  });
  if (!p) return;

  await notifyPaymentSuccess({
    userId: p.userId ?? p.user?.id ?? null,
    customerEmail: p.request?.customerEmail ?? p.user?.email ?? null,
    customerPhone: p.request?.customerPhone ?? p.user?.phone ?? null,
    paymentNumber: p.paymentNumber,
    reference: p.request?.reference ?? p.paymentNumber,
    amount: String(p.amount),
    method: p.method,
  });
}

async function createGatewayOrderForPayment(input: {
  userId: string;
  requestId?: string;
  estimateId?: string;
  purpose: PaymentPurpose;
  amount: string;
  note?: string;
}) {
  const gateway = getPaymentGateway();

  const amountPaise = toPaise(Number(input.amount));
  const paymentNumber = await generatePaymentNumber();

  const gatewayOrder = await gateway.createOrder({
    amountPaise,
    currency: "INR",
    receipt: paymentNumber,
    notes: {
      userId: input.userId,
      purpose: input.purpose,
      requestId: input.requestId ?? "",
      estimateId: input.estimateId ?? "",
    },
  });

  const payment = await prisma.payment.create({
    data: {
      paymentNumber,
      userId: input.userId,
      requestId: input.requestId,
      estimateId: input.estimateId,
      purpose: input.purpose,
      method: PaymentMethod.GATEWAY,
      status: PaymentStatus.INITIATED,
      amount: paiseToDecimalString(amountPaise),
      gatewayProvider: "razorpay",
      gatewayOrderId: gatewayOrder.orderId,
      note: input.note ?? null,
    },
  });

  return payment;
}

export async function createRazorpayOrderForPayment(
  userId: string,
  body: unknown
) {
  const raw =
    body && typeof body === "object"
      ? (body as { paymentNumber?: unknown; paymentId?: unknown })
      : {};

  const paymentNumber =
    typeof raw.paymentNumber === "string" ? raw.paymentNumber.trim() : "";
  const paymentId =
    typeof raw.paymentId === "string" ? raw.paymentId.trim() : "";

  if (!paymentNumber && !paymentId) {
    throw new AppError("PAYMENT_REFERENCE_REQUIRED", 400);
  }

  const payment = await prisma.payment.findFirst({
    where: {
      ...(paymentNumber ? { paymentNumber } : { id: paymentId }),
      userId,
    },
  });

  if (!payment) {
    throw new AppError("PAYMENT_NOT_FOUND", 404);
  }

  if (payment.status === PaymentStatus.SUCCESS) {
    throw new AppError("PAYMENT_ALREADY_COMPLETED", 400, {
      paymentId: payment.id,
    });
  }

  if (
    payment.status !== PaymentStatus.PENDING &&
    payment.status !== PaymentStatus.INITIATED &&
    payment.status !== PaymentStatus.FAILED
  ) {
    throw new AppError("PAYMENT_NOT_PAYABLE", 400);
  }

  if (payment.gatewayOrderId) {
    return {
      id: payment.id,
      paymentNumber: payment.paymentNumber,
      gatewayOrderId: payment.gatewayOrderId,
      orderId: payment.gatewayOrderId,
      amount: payment.amount.toString(),
      currency: payment.currency,
      status: payment.status,
    };
  }

  const amountPaise = toPaise(Number(payment.amount));
  if (!Number.isFinite(amountPaise) || amountPaise <= 0) {
    throw new AppError("INVALID_PAYMENT_AMOUNT", 400);
  }

  const gateway = getPaymentGateway();

  const gatewayOrder = await gateway.createOrder({
    amountPaise,
    currency: payment.currency || "INR",
    receipt: payment.paymentNumber,
    notes: {
      userId,
      paymentId: payment.id,
      paymentNumber: payment.paymentNumber,
      purpose: payment.purpose ?? "",
      requestId: payment.requestId ?? "",
      estimateId: payment.estimateId ?? "",
    },
  });

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      method: PaymentMethod.GATEWAY,
      gatewayProvider: "razorpay",
      gatewayOrderId: gatewayOrder.orderId,
      status: PaymentStatus.INITIATED,
      failedReason: null,
    },
  });

  return {
    id: updated.id,
    paymentNumber: updated.paymentNumber,
    gatewayOrderId: updated.gatewayOrderId,
    orderId: updated.gatewayOrderId,
    amount: updated.amount.toString(),
    currency: updated.currency,
    status: updated.status,
  };
}

export async function createCustomerGatewayPayment(
  userId: string,
  body: unknown
) {
  const input = customerCreatePaymentSchema.parse(body);

  if (input.sourceType === "REQUEST_INSPECTION") {
    const request = await prisma.serviceRequest.findFirst({
      where: {
        id: input.sourceId,
        userId,
      },
      include: {
        service: true,
      },
    });

    if (!request) {
      throw new AppError("REQUEST_NOT_FOUND", 404);
    }

    if (!request.service.visitFee) {
      throw new AppError("VISIT_FEE_NOT_CONFIGURED", 400);
    }

    await assertNoSuccessfulPayment({
      requestId: request.id,
      purpose: PaymentPurpose.INSPECTION,
    });

    return createGatewayOrderForPayment({
      userId,
      requestId: request.id,
      purpose: PaymentPurpose.INSPECTION,
      amount: request.service.visitFee.toString(),
      note: `Inspection fee for ${request.service.name}`,
    });
  }

  if (input.sourceType === "REQUEST_BOOKING") {
    const request = await prisma.serviceRequest.findFirst({
      where: {
        id: input.sourceId,
        userId,
      },
      include: {
        service: true,
      },
    });

    if (!request) {
      throw new AppError("REQUEST_NOT_FOUND", 404);
    }

    if (!request.service.basePrice) {
      throw new AppError("SERVICE_PRICE_NOT_CONFIGURED", 400);
    }

    await assertNoSuccessfulPayment({
      requestId: request.id,
      purpose: PaymentPurpose.BOOKING,
    });

    return createGatewayOrderForPayment({
      userId,
      requestId: request.id,
      purpose: PaymentPurpose.BOOKING,
      amount: request.service.basePrice.toString(),
      note: `Booking payment for ${request.service.name}`,
    });
  }

  if (input.sourceType === "ESTIMATE") {
    const estimate = await prisma.estimate.findFirst({
      where: {
        id: input.sourceId,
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

    if (estimate.status !== EstimateStatus.APPROVED) {
      throw new AppError("ESTIMATE_NOT_APPROVED", 400);
    }

    await assertNoSuccessfulPayment({
      estimateId: estimate.id,
      purpose: PaymentPurpose.ESTIMATE,
    });

    return createGatewayOrderForPayment({
      userId,
      requestId: estimate.requestId,
      estimateId: estimate.id,
      purpose: PaymentPurpose.ESTIMATE,
      amount: estimate.totalAmount.toString(),
      note: `Payment for estimate ${estimate.estimateNumber}`,
    });
  }

  throw new AppError("INVALID_PAYMENT_SOURCE", 400);
}

export async function getCustomerPayments(userId: string) {
  return prisma.payment.findMany({
    where: { userId },
    include: {
      invoice: true,
      request: {
        select: {
          reference: true,
          service: {
            select: {
              name: true,
            },
          },
        },
      },
      estimate: {
        select: {
          estimateNumber: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function getCustomerPaymentByNumber(
  paymentNumber: string,
  userId: string
) {
  const payment = await prisma.payment.findFirst({
    where: {
      paymentNumber,
      userId,
    },
    include: {
      invoice: true,
      request: {
        select: {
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
    },
  });

  if (!payment) {
    throw new AppError("PAYMENT_NOT_FOUND", 404);
  }

  return payment;
}

async function createInvoiceForPayment(paymentId: string) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { invoice: true },
  });

  if (!payment) {
    throw new AppError("PAYMENT_NOT_FOUND", 404);
  }

  if (payment.invoice) {
    return payment.invoice;
  }

  const invoiceNumber = await generateInvoiceNumber();

  return prisma.invoice.create({
    data: {
      invoiceNumber,
      paymentId: payment.id,
      amount: payment.amount,
      totalAmount: payment.amount,
      currency: payment.currency,
      issuedAt: payment.paidAt ?? new Date(),
    },
  });
}

async function applyPaymentSideEffects(paymentId: string) {
  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: {
      request: true,
    },
  });

  if (!payment || !payment.requestId || !payment.request) {
    return;
  }

  if (
    payment.purpose === PaymentPurpose.ESTIMATE &&
    payment.request.status === RequestStatus.ESTIMATE_APPROVED
  ) {
    await prisma.$transaction([
      prisma.serviceRequest.update({
        where: { id: payment.requestId },
        data: { status: RequestStatus.WORK_IN_PROGRESS },
      }),
      prisma.requestStatusHistory.create({
        data: {
          requestId: payment.requestId,
          fromStatus: RequestStatus.ESTIMATE_APPROVED,
          toStatus: RequestStatus.WORK_IN_PROGRESS,
          note: `Payment received: ${payment.paymentNumber}`,
        },
      }),
    ]);
    return;
  }

  if (
    payment.purpose === PaymentPurpose.BOOKING &&
    payment.request.status === RequestStatus.PAYMENT_PENDING
  ) {
    await prisma.$transaction([
      prisma.serviceRequest.update({
        where: { id: payment.requestId },
        data: { status: RequestStatus.WORK_IN_PROGRESS },
      }),
      prisma.requestStatusHistory.create({
        data: {
          requestId: payment.requestId,
          fromStatus: RequestStatus.PAYMENT_PENDING,
          toStatus: RequestStatus.WORK_IN_PROGRESS,
          note: `Fixed booking payment confirmed (${payment.paymentNumber}) — ready for worker assignment`,
        },
      }),
    ]);
  }
}

export async function verifyRazorpayPayment(userId: string, body: unknown) {
  const input = verifyRazorpayPaymentSchema.parse(body);

  const payment = await prisma.payment.findFirst({
    where: {
      paymentNumber: input.paymentNumber,
      userId,
    },
  });

  if (!payment) {
    throw new AppError("PAYMENT_NOT_FOUND", 404);
  }

  if (payment.status === PaymentStatus.SUCCESS) {
    return payment;
  }

  if (
    payment.status !== PaymentStatus.INITIATED &&
    payment.status !== PaymentStatus.PENDING
  ) {
    throw new AppError("PAYMENT_NOT_VERIFIABLE", 400);
  }

  const gateway = getPaymentGateway();

  const isValid = await gateway.verifySignature({
    orderId: input.razorpayOrderId,
    paymentId: input.razorpayPaymentId,
    signature: input.razorpaySignature,
  });

  if (!isValid) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.FAILED,
        failedReason: "Signature verification failed",
      },
    });

    throw new AppError("PAYMENT_SIGNATURE_INVALID", 400);
  }

  const updatedPayment = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: PaymentStatus.SUCCESS,
      gatewayOrderId: input.razorpayOrderId,
      gatewayPaymentId: input.razorpayPaymentId,
      gatewaySignature: input.razorpaySignature,
      paidAt: new Date(),
    },
  });

  await createInvoiceForPayment(updatedPayment.id);
  await applyPaymentSideEffects(updatedPayment.id);
  void emitPaymentSuccessNotification(updatedPayment.id);

  return updatedPayment;
}

export async function handleRazorpayWebhook(rawBody: string, signature: string) {
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!webhookSecret) {
    throw new AppError("WEBHOOK_SECRET_NOT_CONFIGURED", 500);
  }

  const expected = createHmac("sha256", webhookSecret)
    .update(rawBody)
    .digest("hex");

  let isValid = false;

  try {
    isValid = timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    isValid = false;
  }

  if (!isValid) {
    throw new AppError("WEBHOOK_SIGNATURE_INVALID", 400);
  }

  const event = JSON.parse(rawBody);

  if (event.event === "payment.captured") {
    const entity = event.payload?.payment?.entity;

    if (!entity) {
      return { ignored: true };
    }

    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          { gatewayOrderId: entity.order_id },
          { gatewayPaymentId: entity.id },
        ],
      },
    });

    if (!payment) {
      return { ignored: true };
    }

    if (payment.status === PaymentStatus.SUCCESS) {
      return { alreadyProcessed: true };
    }

    const updatedPayment = await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.SUCCESS,
        gatewayPaymentId: entity.id,
        webhookVerified: true,
        paidAt: new Date(),
      },
    });

    await createInvoiceForPayment(updatedPayment.id);
    await applyPaymentSideEffects(updatedPayment.id);
    void emitPaymentSuccessNotification(updatedPayment.id);

    return { processed: true };
  }

  if (event.event === "payment.failed") {
    const entity = event.payload?.payment?.entity;

    if (!entity) {
      return { ignored: true };
    }

    const payment = await prisma.payment.findFirst({
      where: {
        OR: [
          { gatewayOrderId: entity.order_id },
          { gatewayPaymentId: entity.id },
        ],
      },
    });

    if (!payment) {
      return { ignored: true };
    }

    if (payment.status !== PaymentStatus.SUCCESS) {
      await prisma.payment.update({
        where: { id: payment.id },
        data: {
          status: PaymentStatus.FAILED,
          failedReason: entity.error_description ?? "Payment failed",
        },
      });
    }

    return { processed: true };
  }

  return { ignored: true };
}

export async function createAdminManualPayment(body: unknown) {
  const input = adminManualPaymentSchema.parse(body);

  const request = await prisma.serviceRequest.findUnique({
    where: { id: input.requestId },
  });

  if (!request) {
    throw new AppError("REQUEST_NOT_FOUND", 404);
  }

  if (input.estimateId) {
    const estimate = await prisma.estimate.findFirst({
      where: {
        id: input.estimateId,
        requestId: input.requestId,
      },
    });

    if (!estimate) {
      throw new AppError("ESTIMATE_NOT_FOUND", 404);
    }
  }

  const paymentNumber = await generatePaymentNumber();
  const amount = input.amount.toFixed(2);

  const payment = await prisma.payment.create({
    data: {
      paymentNumber,
      userId: request.userId,
      requestId: request.id,
      estimateId: input.estimateId,
      purpose: input.purpose,
      method: input.method,
      status: PaymentStatus.SUCCESS,
      amount,
      paidAt: input.paidAt ?? new Date(),
      note: input.note ?? null,
    },
  });

  await createInvoiceForPayment(payment.id);
  await applyPaymentSideEffects(payment.id);
  void emitPaymentSuccessNotification(payment.id);

  return payment;
}

export async function getAdminPayments(requestId?: string) {
  return prisma.payment.findMany({
    where: requestId ? { requestId } : {},
    include: {
      user: {
        select: {
          name: true,
          phone: true,
        },
      },
      request: {
        select: {
          reference: true,
        },
      },
      invoice: true,
    },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
}

export async function refundPayment(paymentId: string, body: unknown) {
  const input = refundPaymentSchema.parse(body);

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
  });

  if (!payment) {
    throw new AppError("PAYMENT_NOT_FOUND", 404);
  }

  if (payment.status !== PaymentStatus.SUCCESS) {
    throw new AppError("PAYMENT_NOT_REFUNDABLE", 400);
  }

  const amountPaise = toPaise(Number(payment.amount));

  if (payment.method === PaymentMethod.GATEWAY) {
    if (!payment.gatewayPaymentId) {
      throw new AppError("GATEWAY_PAYMENT_ID_MISSING", 400);
    }

    const gateway = getPaymentGateway();

    const refund = await gateway.refundPayment({
      gatewayPaymentId: payment.gatewayPaymentId,
      amountPaise,
    });

    const refundRecord = await prisma.refund.create({
      data: {
        paymentId: payment.id,
        amount: payment.amount,
        status: "INITIATED",
        gatewayRefundId: refund.refundId,
        reason: input.reason ?? null,
      },
    });

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: PaymentStatus.REFUNDED,
      },
    });

    return refundRecord;
  }

  const refundRecord = await prisma.refund.create({
    data: {
      paymentId: payment.id,
      amount: payment.amount,
      status: "SUCCESS",
      reason: input.reason ?? null,
    },
  });

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      status: PaymentStatus.REFUNDED,
    },
  });

  return refundRecord;
}

export async function createWorkerCollectionPayment(input: {
  workerId: string;
  jobId: string;
  amount: number;
  method: "CASH" | "UPI";
  note?: string;
}) {
  const job = await prisma.job.findFirst({
    where: {
      id: input.jobId,
      workerId: input.workerId,
    },
    include: {
      request: true,
    },
  });

  if (!job) {
    throw new AppError("JOB_NOT_FOUND", 404);
  }

  if (job.status === "CANCELLED") {
    throw new AppError("JOB_CANCELLED", 400);
  }

  const paymentNumber = await generatePaymentNumber();
  const amountDecimal = input.amount.toFixed(2);

  const payment = await prisma.payment.create({
    data: {
      paymentNumber,
      userId: job.request.userId,
      requestId: job.requestId,
      jobId: job.id,
      purpose: PaymentPurpose.COLLECTION,
      method: input.method,
      status: PaymentStatus.SUCCESS,
      amount: amountDecimal,
      paidAt: new Date(),
      note: input.note ?? null,
      collectedById: input.workerId,
    },
  });

  await createInvoiceForPayment(payment.id);
  void emitPaymentSuccessNotification(payment.id);

  return payment;
}

export async function markPaymentPaid(
  id: string,
  options?: { note?: string }
) {
  const existing = await prisma.payment.findUnique({
    where: { id },
    select: {
      id: true,
      paymentNumber: true,
      purpose: true,
      requestId: true,
      status: true,
      note: true,
      paidAt: true,
    },
  });

  if (!existing) {
    const err = new Error("Payment not found") as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  if (existing.status === PaymentStatus.REFUNDED) {
    const err = new Error("Refunded payment cannot be marked as paid") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  const extraNote = options?.note?.trim();
  const mergedNote = extraNote
    ? [existing.note, `Receipt note: ${extraNote}`].filter(Boolean).join(" | ")
    : existing.note;

  const updated = await prisma.payment.update({
    where: { id },
    data: {
      status: PaymentStatus.SUCCESS,
      paidAt: existing.paidAt ?? new Date(),
      failedReason: null,
      note: mergedNote,
    },
    select: {
      id: true,
      paymentNumber: true,
      purpose: true,
      method: true,
      status: true,
      amount: true,
      note: true,
      paidAt: true,
      updatedAt: true,
    },
  });

  const invoice = await createInvoiceForPayment(updated.id);
  await applyPaymentSideEffects(updated.id);
  void emitPaymentSuccessNotification(updated.id);

  return {
    ...updated,
    invoice,
  };
}

export async function cancelPayment(id: string) {
  const existing = await prisma.payment.findUnique({
    where: { id },
    select: {
      id: true,
      status: true,
    },
  });

  if (!existing) {
    const err = new Error("Payment not found") as Error & { statusCode?: number };
    err.statusCode = 404;
    throw err;
  }

  if (existing.status === PaymentStatus.SUCCESS) {
    const err = new Error("Completed payment cannot be cancelled") as Error & {
      statusCode?: number;
    };
    err.statusCode = 400;
    throw err;
  }

  return prisma.payment.update({
    where: { id },
    data: {
      status: PaymentStatus.CANCELLED,
    },
    select: {
      id: true,
      paymentNumber: true,
      purpose: true,
      method: true,
      status: true,
      amount: true,
      updatedAt: true,
    },
  });
}

export async function requestCustomerCashPayment(params: {
  paymentNumber: string;
  userId: string;
  userName?: string | null;
  userPhone?: string | null;
  note?: string;
}) {
  const payment = await prisma.payment.findFirst({
    where: {
      paymentNumber: params.paymentNumber,
      userId: params.userId,
    },
  });

  if (!payment) {
    throw new AppError("Payment not found", 404);
  }

  if (
    payment.status === PaymentStatus.SUCCESS ||
    payment.status === PaymentStatus.REFUNDED
  ) {
    throw new AppError(
      "Completed or refunded payment cannot switch to cash",
      400
    );
  }

  const updated = await prisma.payment.update({
    where: { id: payment.id },
    data: {
      method: PaymentMethod.CASH,
      status: PaymentStatus.PENDING,
      gatewayProvider: null,
      gatewayOrderId: null,
      gatewayPaymentId: null,
      gatewaySignature: null,
      failedReason: null,
      note:
        params.note ||
        payment.note ||
        "Customer requested cash/offline settlement",
    },
  });

  await prisma.notification.create({
    data: {
      role: "ADMIN",
      type: "PAYMENT_SUCCESS",
      title: `Cash Request (${updated.paymentNumber})`,
      message: `${params.userName || params.userPhone || "Customer"} requested cash payment of ₹${updated.amount}.`,
      metadata: {
        paymentId: updated.id,
        paymentNumber: updated.paymentNumber,
        mode: "CASH_REQUEST",
      },
    },
  });

  return updated;
}