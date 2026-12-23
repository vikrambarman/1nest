import { prisma } from "@/lib/prisma";
import type { NotificationType, Prisma, UserRole } from "@1nest/db";

export type NotificationChannel = "EMAIL" | "WHATSAPP" | "SMS";

export type CreateNotificationInput = {
  userId?: string | null;
  role?: UserRole | null;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Prisma.InputJsonValue;
  channels?: NotificationChannel[];
  emailTo?: string | null;
  phoneTo?: string | null;
  whatsappTemplateId?: string | null;
  whatsappVariables?: string;
};

export function normalizeChannels(
  channels?: ReadonlyArray<string> | null
): NotificationChannel[] {
  const allowed = new Set<NotificationChannel>();
  if (Array.isArray(channels)) {
    for (const raw of channels) {
      const upper = String(raw).trim().toUpperCase();
      if (upper === "EMAIL" || upper === "WHATSAPP" || upper === "SMS") {
        allowed.add(upper);
      }
    }
  }
  if (allowed.size === 0) {
    allowed.add("EMAIL");
  }
  return Array.from(allowed);
}

function isEmailEnabled(): boolean {
  return process.env.FEATURE_EMAIL_NOTIFICATIONS !== "false";
}

async function sendEmailAlert(to: string, subject: string, html: string) {
  if (!isEmailEnabled()) return;
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return;

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || "1nest Ops <no-reply@1nest.in>",
      to: [to],
      subject,
      html,
    }),
  }).catch((err) => {
    console.error("[notification/email] failed:", err);
  });
}

async function sendWhatsAppAlert(
  phone: string,
  templateId: string | null | undefined,
  variablesValues: string | undefined
) {
  if (process.env.FAST2SMS_WHATSAPP_ENABLED !== "true") return;
  const apiKey = process.env.FAST2SMS_API_KEY;
  const phoneNumberId = process.env.FAST2SMS_WA_PHONE_NUMBER_ID;
  if (!apiKey || !phoneNumberId || !templateId) return;

  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  await fetch("https://www.fast2sms.com/dev/whatsapp", {
    method: "POST",
    headers: {
      authorization: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message_id: templateId,
      phone_number_id: phoneNumberId,
      numbers: cleanPhone,
      variables_values: variablesValues ?? "",
    }),
  }).catch((err) => {
    console.error("[notification/whatsapp] failed:", err);
  });
}

async function sendSmsAlert(phone: string, message: string) {
  if (process.env.FAST2SMS_SMS_ENABLED !== "true") return;
  const apiKey = process.env.FAST2SMS_API_KEY;
  if (!apiKey) return;

  const cleanPhone = phone.replace(/\D/g, "").slice(-10);
  const route = process.env.FAST2SMS_SMS_ROUTE || "q";
  const body: Record<string, string> = {
    route,
    numbers: cleanPhone,
    message,
  };
  if (route === "dlt") {
    if (process.env.FAST2SMS_SENDER_ID) {
      body.sender_id = process.env.FAST2SMS_SENDER_ID;
    }
    if (process.env.FAST2SMS_DLT_MESSAGE_ID) {
      body.message = process.env.FAST2SMS_DLT_MESSAGE_ID;
    }
  }

  await fetch("https://www.fast2sms.com/dev/bulkV2", {
    method: "POST",
    headers: {
      authorization: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  }).catch((err) => {
    console.error("[notification/sms] failed:", err);
  });
}

export async function createNotification(input: CreateNotificationInput) {
  const channels = normalizeChannels(input.channels);
  const baseMetadata =
    input.metadata && typeof input.metadata === "object" && !Array.isArray(input.metadata)
      ? (input.metadata as Record<string, Prisma.InputJsonValue>)
      : {};

  const record = await prisma.notification.create({
    data: {
      userId: input.userId ?? null,
      role: input.role ?? null,
      type: input.type,
      title: input.title,
      message: input.message,
      metadata: {
        ...baseMetadata,
        channels,
      },
    },
  });

  if (channels.includes("EMAIL") && input.emailTo) {
    await sendEmailAlert(
      input.emailTo,
      `1nest: ${input.title}`,
      `<p>${input.message}</p>`
    );
  }

  if (channels.includes("WHATSAPP") && input.phoneTo && input.whatsappTemplateId) {
    await sendWhatsAppAlert(
      input.phoneTo,
      input.whatsappTemplateId,
      input.whatsappVariables
    );
  }

  if (channels.includes("SMS") && input.phoneTo) {
    await sendSmsAlert(input.phoneTo, `1nest: ${input.message}`);
  }

  return record;
}

export async function dispatchNotificationSafe(input: CreateNotificationInput) {
  try {
    return await createNotification(input);
  } catch (err) {
    console.error(`[notification/${input.type}] failed:`, err);
    return null;
  }
}

export async function notifyAdminLogin(input: {
  adminUserId: string;
  adminName?: string;
  adminEmail: string;
  adminPhone?: string | null;
  channel: string;
  ipAddress?: string;
  userAgent?: string;
}) {
  const loggedAt = new Date().toISOString();
  const message = `${input.adminName || input.adminEmail} signed in via ${input.channel}${input.ipAddress ? ` from ${input.ipAddress}` : ""}.`;

  return dispatchNotificationSafe({
    userId: input.adminUserId,
    role: "ADMIN",
    type: "ADMIN_LOGIN",
    title: "Admin Login Detected",
    message,
    channels: ["EMAIL"],
    metadata: {
      channel: input.channel,
      ipAddress: input.ipAddress ?? null,
      userAgent: input.userAgent ?? null,
      loggedInAt: loggedAt,
    },
    emailTo: input.adminEmail,
    phoneTo: input.adminPhone,
    whatsappTemplateId: process.env.FAST2SMS_WA_LOGIN_ALERT_ID,
    whatsappVariables: `${input.channel} (${input.ipAddress ?? "unknown"})|${loggedAt}`,
  });
}

export async function notifyPasswordChanged(input: {
  adminUserId: string;
  adminEmail: string;
  adminPhone?: string | null;
  ipAddress?: string;
}) {
  const message = `Your 1nest admin password was updated${input.ipAddress ? ` from ${input.ipAddress}` : ""}.`;

  return dispatchNotificationSafe({
    userId: input.adminUserId,
    role: "ADMIN",
    type: "PASSWORD_CHANGED",
    title: "Admin Password Changed",
    message,
    channels: ["EMAIL"],
    metadata: { ipAddress: input.ipAddress ?? null },
    emailTo: input.adminEmail,
  });
}

export async function notifyNewRequest(input: {
  reference: string;
  customerName: string;
  serviceName: string;
  requestId: string;
}) {
  return dispatchNotificationSafe({
    role: "ADMIN",
    type: "NEW_REQUEST",
    title: `New Request ${input.reference}`,
    message: `${input.customerName} requested ${input.serviceName} (${input.reference}).`,
    channels: ["EMAIL"],
    metadata: { requestId: input.requestId, reference: input.reference },
    emailTo: process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_LOGIN_EMAIL,
    phoneTo: process.env.ADMIN_ALERT_PHONE || process.env.ADMIN_LOGIN_PHONE,
    whatsappTemplateId: process.env.FAST2SMS_WA_NEW_REQUEST_ID,
    whatsappVariables: `${input.reference}|${input.customerName}|${input.serviceName}`,
  });
}

export async function notifyEstimateSent(input: {
  userId?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  reference: string;
  estimateNumber: string;
  totalAmount: string;
  requestId: string;
  channels?: NotificationChannel[];
}) {
  const message = `Estimate ${input.estimateNumber} for ₹${input.totalAmount} has been sent for request ${input.reference}.`;

  return dispatchNotificationSafe({
    userId: input.userId ?? null,
    role: "CUSTOMER",
    type: "ESTIMATE_APPROVED" as NotificationType, // replace with ESTIMATE_SENT after schema enum migration
    title: `Estimate Sent (${input.estimateNumber})`,
    message,
    channels: normalizeChannels(input.channels),
    metadata: {
      requestId: input.requestId,
      estimateNumber: input.estimateNumber,
      totalAmount: input.totalAmount,
      event: "ESTIMATE_SENT",
    },
    emailTo: input.customerEmail,
    phoneTo: input.customerPhone,
    whatsappTemplateId: process.env.FAST2SMS_WA_ESTIMATE_SENT_ID,
    whatsappVariables: `${input.estimateNumber}|${input.reference}|${input.totalAmount}`,
  });
}

export async function notifyEstimateApproved(input: {
  userId?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  reference: string;
  estimateNumber: string;
  totalAmount: string;
  requestId: string;
  channels?: NotificationChannel[];
}) {
  const message = `Estimate ${input.estimateNumber} for ₹${input.totalAmount} was approved on request ${input.reference}.`;

  await dispatchNotificationSafe({
    role: "ADMIN",
    type: "ESTIMATE_APPROVED",
    title: `Estimate Approved (${input.estimateNumber})`,
    message,
    channels: ["EMAIL"],
    metadata: {
      requestId: input.requestId,
      estimateNumber: input.estimateNumber,
      totalAmount: input.totalAmount,
    },
    emailTo: process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_LOGIN_EMAIL,
  });

  if (input.userId || input.customerEmail || input.customerPhone) {
    return dispatchNotificationSafe({
      userId: input.userId ?? null,
      role: "CUSTOMER",
      type: "ESTIMATE_APPROVED",
      title: `Estimate Approved (${input.estimateNumber})`,
      message,
      channels: normalizeChannels(input.channels),
      metadata: {
        requestId: input.requestId,
        estimateNumber: input.estimateNumber,
        totalAmount: input.totalAmount,
      },
      emailTo: input.customerEmail,
      phoneTo: input.customerPhone,
    });
  }

  return null;
}

export async function notifyEstimateRejected(input: {
  userId?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  reference: string;
  estimateNumber: string;
  reason?: string | null;
  requestId: string;
  channels?: NotificationChannel[];
}) {
  const message = `Estimate ${input.estimateNumber} for request ${input.reference} was rejected${input.reason ? `: ${input.reason}` : "."}`;

  await dispatchNotificationSafe({
    role: "ADMIN",
    type: "ESTIMATE_APPROVED" as NotificationType, // replace with ESTIMATE_REJECTED after schema enum migration
    title: `Estimate Rejected (${input.estimateNumber})`,
    message,
    channels: ["EMAIL"],
    metadata: {
      requestId: input.requestId,
      estimateNumber: input.estimateNumber,
      reason: input.reason ?? null,
      event: "ESTIMATE_REJECTED",
    },
    emailTo: process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_LOGIN_EMAIL,
  });

  if (input.userId || input.customerEmail || input.customerPhone) {
    return dispatchNotificationSafe({
      userId: input.userId ?? null,
      role: "CUSTOMER",
      type: "ESTIMATE_APPROVED" as NotificationType,
      title: `Estimate Rejected (${input.estimateNumber})`,
      message,
      channels: normalizeChannels(input.channels),
      metadata: {
        requestId: input.requestId,
        estimateNumber: input.estimateNumber,
        reason: input.reason ?? null,
        event: "ESTIMATE_REJECTED",
      },
      emailTo: input.customerEmail,
      phoneTo: input.customerPhone,
    });
  }

  return null;
}

export async function notifyRequestStatusChanged(input: {
  userId?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  reference: string;
  fromStatus: string;
  toStatus: string;
  note?: string | null;
  requestId: string;
  channels?: NotificationChannel[];
}) {
  const message = `Request ${input.reference} moved from ${input.fromStatus} to ${input.toStatus}${input.note ? ` (${input.note})` : ""}.`;

  await dispatchNotificationSafe({
    role: "ADMIN",
    type: "JOB_STATUS_CHANGED",
    title: `Request ${input.toStatus} (${input.reference})`,
    message,
    channels: ["EMAIL"],
    metadata: {
      requestId: input.requestId,
      reference: input.reference,
      fromStatus: input.fromStatus,
      toStatus: input.toStatus,
    },
    emailTo: process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_LOGIN_EMAIL,
  });

  if (input.userId || input.customerEmail || input.customerPhone) {
    return dispatchNotificationSafe({
      userId: input.userId ?? null,
      role: "CUSTOMER",
      type: "JOB_STATUS_CHANGED",
      title: `Request Update: ${input.toStatus}`,
      message,
      channels: normalizeChannels(input.channels),
      metadata: {
        requestId: input.requestId,
        reference: input.reference,
        fromStatus: input.fromStatus,
        toStatus: input.toStatus,
      },
      emailTo: input.customerEmail,
      phoneTo: input.customerPhone,
    });
  }

  return null;
}

export async function notifyPaymentSuccess(input: {
  userId?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  paymentNumber: string;
  reference: string;
  amount: string;
  method: string;
  channels?: NotificationChannel[];
}) {
  const message = `Payment of ₹${input.amount} succeeded for request ${input.reference} (${input.paymentNumber}) via ${input.method}.`;

  await dispatchNotificationSafe({
    role: "ADMIN",
    type: "PAYMENT_SUCCESS",
    title: `Payment Received (${input.paymentNumber})`,
    message,
    channels: ["EMAIL"],
    metadata: {
      paymentNumber: input.paymentNumber,
      reference: input.reference,
      amount: input.amount,
      method: input.method,
    },
    emailTo: process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_LOGIN_EMAIL,
    phoneTo: process.env.ADMIN_ALERT_PHONE || process.env.ADMIN_LOGIN_PHONE,
    whatsappTemplateId: process.env.FAST2SMS_WA_PAYMENT_SUCCESS_ID,
    whatsappVariables: `${input.amount}|${input.reference}|${input.method}`,
  });

  if (input.userId || input.customerEmail || input.customerPhone) {
    return dispatchNotificationSafe({
      userId: input.userId ?? null,
      role: "CUSTOMER",
      type: "PAYMENT_SUCCESS",
      title: "Payment Confirmed",
      message,
      channels: normalizeChannels(input.channels),
      metadata: {
        paymentNumber: input.paymentNumber,
        reference: input.reference,
        amount: input.amount,
        method: input.method,
      },
      emailTo: input.customerEmail,
      phoneTo: input.customerPhone,
    });
  }

  return null;
}

export async function notifyJobAssigned(input: {
  workerId: string;
  workerEmail?: string | null;
  workerPhone?: string | null;
  jobNumber: string;
  reference: string;
  channels?: NotificationChannel[];
}) {
  const message = `Job ${input.jobNumber} (Request ${input.reference}) has been assigned.`;

  await dispatchNotificationSafe({
    role: "ADMIN",
    type: "JOB_ASSIGNED",
    title: `Job Assigned (${input.jobNumber})`,
    message,
    channels: ["EMAIL"],
    metadata: { jobNumber: input.jobNumber, reference: input.reference, workerId: input.workerId },
  });

  return dispatchNotificationSafe({
    userId: input.workerId,
    role: "WORKER",
    type: "JOB_ASSIGNED",
    title: `New Job Assigned (${input.jobNumber})`,
    message,
    channels: normalizeChannels(input.channels),
    metadata: { jobNumber: input.jobNumber, reference: input.reference },
    emailTo: input.workerEmail,
    phoneTo: input.workerPhone,
  });
}

export async function notifyJobStatusChanged(input: {
  userId?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  jobNumber: string;
  reference: string;
  status: string;
  channels?: NotificationChannel[];
}) {
  const message = `Job ${input.jobNumber} (${input.reference}) status is now ${input.status}.`;

  await dispatchNotificationSafe({
    role: "ADMIN",
    type: "JOB_STATUS_CHANGED",
    title: `Job ${input.status} (${input.jobNumber})`,
    message,
    channels: ["EMAIL"],
    metadata: { jobNumber: input.jobNumber, reference: input.reference, status: input.status },
    emailTo: process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_LOGIN_EMAIL,
  });

  if (input.userId || input.customerEmail || input.customerPhone) {
    return dispatchNotificationSafe({
      userId: input.userId ?? null,
      role: "CUSTOMER",
      type: "JOB_STATUS_CHANGED",
      title: `Service Update: ${input.status}`,
      message,
      channels: normalizeChannels(input.channels),
      metadata: { jobNumber: input.jobNumber, reference: input.reference, status: input.status },
      emailTo: input.customerEmail,
      phoneTo: input.customerPhone,
    });
  }

  return null;
}
