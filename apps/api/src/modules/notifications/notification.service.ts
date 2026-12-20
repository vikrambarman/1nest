import { prisma } from "@/lib/prisma";
import type { NotificationType, Prisma, UserRole } from "@1nest/db";

export type CreateNotificationInput = {
  userId?: string | null;
  role?: UserRole | null;
  type: NotificationType;
  title: string;
  message: string;
  metadata?: Prisma.InputJsonValue;
  emailTo?: string | null;
  phoneTo?: string | null;
  whatsappTemplateId?: string | null;
  whatsappVariables?: string;
};

async function sendEmailAlert(to: string, subject: string, html: string) {
  if (process.env.FEATURE_EMAIL_NOTIFICATIONS !== "true") return;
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

  await fetch("https://www.fast2sms.com/dev/whatsapp", {
    method: "POST",
    headers: {
      authorization: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message_id: templateId,
      phone_number_id: phoneNumberId,
      numbers: phone,
      variables_values: variablesValues ?? "",
    }),
  }).catch((err) => {
    console.error("[notification/whatsapp] failed:", err);
  });
}

export async function createNotification(input: CreateNotificationInput) {
  const record = await prisma.notification.create({
    data: {
      userId: input.userId ?? null,
      role: input.role ?? null,
      type: input.type,
      title: input.title,
      message: input.message,
      metadata: input.metadata ?? undefined,
    },
  });

  if (input.emailTo) {
    await sendEmailAlert(
      input.emailTo,
      `1nest: ${input.title}`,
      `<p>${input.message}</p>`
    );
  }

  if (input.phoneTo && input.whatsappTemplateId) {
    await sendWhatsAppAlert(
      input.phoneTo,
      input.whatsappTemplateId,
      input.whatsappVariables
    );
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
    metadata: { requestId: input.requestId, reference: input.reference },
    emailTo: process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_LOGIN_EMAIL,
    phoneTo: process.env.ADMIN_ALERT_PHONE || process.env.ADMIN_LOGIN_PHONE,
    whatsappTemplateId: process.env.FAST2SMS_WA_NEW_REQUEST_ID,
    whatsappVariables: `${input.reference}|${input.customerName}|${input.serviceName}`,
  });
}

export async function notifyEstimateApproved(input: {
  reference: string;
  estimateNumber: string;
  totalAmount: string;
  requestId: string;
}) {
  return dispatchNotificationSafe({
    role: "ADMIN",
    type: "ESTIMATE_APPROVED",
    title: `Estimate Approved (${input.estimateNumber})`,
    message: `Estimate ${input.estimateNumber} for ₹${input.totalAmount} was approved on request ${input.reference}.`,
    metadata: {
      requestId: input.requestId,
      estimateNumber: input.estimateNumber,
      totalAmount: input.totalAmount,
    },
    emailTo: process.env.ADMIN_ALERT_EMAIL || process.env.ADMIN_LOGIN_EMAIL,
  });
}

export async function notifyPaymentSuccess(input: {
  userId?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  paymentNumber: string;
  reference: string;
  amount: string;
  method: string;
}) {
  const message = `Payment of ₹${input.amount} succeeded for request ${input.reference} (${input.paymentNumber}) via ${input.method}.`;

  await dispatchNotificationSafe({
    role: "ADMIN",
    type: "PAYMENT_SUCCESS",
    title: `Payment Received (${input.paymentNumber})`,
    message,
    metadata: {
      paymentNumber: input.paymentNumber,
      reference: input.reference,
      amount: input.amount,
      method: input.method,
    },
    phoneTo: process.env.ADMIN_ALERT_PHONE || process.env.ADMIN_LOGIN_PHONE,
    whatsappTemplateId: process.env.FAST2SMS_WA_PAYMENT_SUCCESS_ID,
    whatsappVariables: `${input.amount}|${input.reference}|${input.method}`,
  });

  if (input.userId || input.customerEmail) {
    return dispatchNotificationSafe({
      userId: input.userId ?? null,
      role: "CUSTOMER",
      type: "PAYMENT_SUCCESS",
      title: "Payment Confirmed",
      message,
      metadata: {
        paymentNumber: input.paymentNumber,
        reference: input.reference,
        amount: input.amount,
      },
      emailTo: input.customerEmail,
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
}) {
  const message = `Job ${input.jobNumber} (Request ${input.reference}) has been assigned.`;

  await dispatchNotificationSafe({
    role: "ADMIN",
    type: "JOB_ASSIGNED",
    title: `Job Assigned (${input.jobNumber})`,
    message,
    metadata: { jobNumber: input.jobNumber, reference: input.reference, workerId: input.workerId },
  });

  return dispatchNotificationSafe({
    userId: input.workerId,
    role: "WORKER",
    type: "JOB_ASSIGNED",
    title: `New Job Assigned (${input.jobNumber})`,
    message,
    metadata: { jobNumber: input.jobNumber, reference: input.reference },
    emailTo: input.workerEmail,
    phoneTo: input.workerPhone,
  });
}

export async function notifyJobStatusChanged(input: {
  userId?: string | null;
  customerEmail?: string | null;
  jobNumber: string;
  reference: string;
  status: string;
}) {
  const message = `Job ${input.jobNumber} (${input.reference}) status is now ${input.status}.`;

  await dispatchNotificationSafe({
    role: "ADMIN",
    type: "JOB_STATUS_CHANGED",
    title: `Job ${input.status} (${input.jobNumber})`,
    message,
    metadata: { jobNumber: input.jobNumber, reference: input.reference, status: input.status },
  });

  if (input.userId || input.customerEmail) {
    return dispatchNotificationSafe({
      userId: input.userId ?? null,
      role: "CUSTOMER",
      type: "JOB_STATUS_CHANGED",
      title: `Service Update: ${input.status}`,
      message,
      metadata: { jobNumber: input.jobNumber, reference: input.reference, status: input.status },
      emailTo: input.customerEmail,
    });
  }

  return null;
}
