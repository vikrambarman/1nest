import { randomInt } from "crypto";
import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hashCode } from "@/lib/hash";
import { signSessionToken } from "@/lib/jwt";
import {
  getOtpProvider,
  type OtpDeliveryChannel,
} from "@/modules/auth/otp-provider";
import {
  notifyAdminLogin,
  notifyPasswordChanged,
} from "@/modules/notifications/notification.service";
import type {
  SendOtpInput,
  VerifyOtpInput,
  AdminLoginInput,
  AdminVerifyOtpInput,
  AdminResendOtpInput,
  AdminForgotPasswordInput,
  AdminResetPasswordInput,
} from "@/modules/auth/auth.schema";
import type { User } from "@1nest/db";

const SESSION_DAYS = 7;

export type SafeUser = {
  id: string;
  phone: string;
  name: string | null;
  email: string | null;
  role: string;
  status: string;
};

function sanitizeUser(user: User): SafeUser {
  return {
    id: user.id,
    phone: user.phone,
    name: user.name,
    email: user.email,
    role: user.role,
    status: user.status,
  };
}

function maskPhone(phone: string): string {
  return `******${phone.slice(-4)}`;
}

function maskEmail(email: string): string {
  const [name, domain] = email.split("@");
  if (!name || !domain) return email;
  return `${name.slice(0, 2)}***@${domain}`;
}

function generateOtpCode(): string {
  return randomInt(100000, 1000000).toString();
}

function getOtpExpiry(): Date {
  const minutes = Number(process.env.OTP_EXPIRY_MINUTES ?? 5);
  return new Date(Date.now() + minutes * 60 * 1000);
}

function hashPassword(password: string): string {
  return hashCode(`pwd:${password}`);
}

function resolveOtpChannel(requested?: OtpDeliveryChannel): OtpDeliveryChannel {
  const envDefault =
    (process.env.OTP_MODE?.toUpperCase() as OtpDeliveryChannel | undefined) ??
    (process.env.FAST2SMS_WHATSAPP_ENABLED === "true" ? "WHATSAPP" : "EMAIL");

  const chosen = requested ?? envDefault;
  if (chosen === "SMS" && process.env.FAST2SMS_SMS_ENABLED !== "true") {
    return envDefault;
  }
  return chosen;
}

export async function sendOtp(input: SendOtpInput) {
  const phone = input.phone;
  const cooldownSeconds = Number(process.env.OTP_COOLDOWN_SECONDS ?? 60);
  const cooldownTime = new Date(Date.now() - cooldownSeconds * 1000);

  const recentOtp = await prisma.otpCode.findFirst({
    where: {
      phone,
      purpose: "CUSTOMER_LOGIN",
      createdAt: { gte: cooldownTime },
    },
    orderBy: { createdAt: "desc" },
  });

  if (recentOtp) {
    throw new AppError("OTP_COOLDOWN", 429, {
      message: "Please wait before requesting another OTP",
    });
  }

  const existingUser = await prisma.user.findUnique({
    where: { phone },
    select: { email: true },
  });

  const channel = resolveOtpChannel(input.channel);
  const targetEmail = (input.email || existingUser?.email || "")
    .trim()
    .toLowerCase();

  if (channel === "EMAIL" && !targetEmail) {
    throw new AppError("EMAIL_REQUIRED_FOR_OTP", 400, {
      message: "Enter email address to receive OTP via Email",
    });
  }

  if ((channel === "WHATSAPP" || channel === "SMS") && !phone) {
    throw new AppError("PHONE_REQUIRED_FOR_OTP", 400, {
      message: "Enter valid mobile number to receive OTP",
    });
  }

  const target = channel === "EMAIL" ? targetEmail : phone;
  const code = generateOtpCode();

  await prisma.otpCode.create({
    data: {
      phone,
      email: targetEmail || null,
      channel,
      purpose: "CUSTOMER_LOGIN",
      codeHash: hashCode(code),
      expiresAt: getOtpExpiry(),
    },
  });

  const provider = getOtpProvider(channel);
  await provider.sendOtp({
    target,
    code,
    purpose: "CUSTOMER_LOGIN",
    channel,
  });

  return {
    channel,
    maskedPhone: maskPhone(phone),
    maskedEmail: targetEmail ? maskEmail(targetEmail) : undefined,
  };
}

export async function verifyOtp(
  input: VerifyOtpInput,
  meta: {
    userAgent?: string;
    ipAddress?: string;
  }
) {
  const phone = input.phone;
  const maxAttempts = Number(process.env.OTP_MAX_ATTEMPTS ?? 5);

  const otp = await prisma.otpCode.findFirst({
    where: {
      phone,
      purpose: "CUSTOMER_LOGIN",
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otp) throw new AppError("OTP_NOT_FOUND", 400);
  if (otp.expiresAt < new Date()) throw new AppError("OTP_EXPIRED", 400);
  if (otp.attempts >= maxAttempts) throw new AppError("OTP_MAX_ATTEMPTS", 429);

  if (hashCode(input.code) !== otp.codeHash) {
    await prisma.otpCode.update({
      where: { id: otp.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError("OTP_INVALID", 400);
  }

  const sessionExpiresAt = new Date(
    Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
  );

  const result = await prisma.$transaction(async (tx) => {
    await tx.otpCode.update({
      where: { id: otp.id },
      data: { consumedAt: new Date() },
    });

    let user = await tx.user.upsert({
      where: { phone },
      update: {},
      create: {
        phone,
        name: input.name || null,
        status: "ACTIVE",
      },
    });

    if (input.name && !user.name) {
      user = await tx.user.update({
        where: { id: user.id },
        data: { name: input.name },
      });
    }

    await tx.serviceRequest.updateMany({
      where: { customerPhone: phone, userId: null },
      data: { userId: user.id },
    });

    const session = await tx.userSession.create({
      data: {
        userId: user.id,
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
        expiresAt: sessionExpiresAt,
      },
    });

    return { user, session };
  });

  const token = await signSessionToken({
    userId: result.user.id,
    sessionId: result.session.id,
    role: result.user.role,
  });

  return { token, user: sanitizeUser(result.user) };
}

export async function revokeSession(sessionId: string) {
  await prisma.userSession.update({
    where: { id: sessionId },
    data: { revokedAt: new Date() },
  });
}

async function resolveAdminUser(emailInput: string) {
  const email = emailInput.trim().toLowerCase();
  const adminUser = await prisma.user.findFirst({
    where: { email, role: "ADMIN", status: "ACTIVE" },
  });

  if (!adminUser) {
    throw new AppError("ADMIN_ACCOUNT_NOT_FOUND", 403, {
      message: "Active admin user record not found",
    });
  }
  return adminUser;
}

async function issueAdminOtp(params: {
  email: string;
  phone: string;
  purpose: "ADMIN_LOGIN" | "FORGOT_PASSWORD";
  requestedChannel?: OtpDeliveryChannel;
}) {
  const channel = resolveOtpChannel(params.requestedChannel);
  const cooldownSeconds = Number(process.env.OTP_COOLDOWN_SECONDS ?? 60);
  const cooldownTime = new Date(Date.now() - cooldownSeconds * 1000);

  const recentOtp = await prisma.otpCode.findFirst({
    where: {
      email: params.email,
      purpose: params.purpose,
      createdAt: { gte: cooldownTime },
    },
    orderBy: { createdAt: "desc" },
  });

  if (recentOtp) {
    throw new AppError("OTP_COOLDOWN", 429, {
      message: `Please wait ${cooldownSeconds}s before requesting another OTP`,
    });
  }

  if (channel !== "EMAIL" && !params.phone) {
    throw new AppError("PHONE_REQUIRED_FOR_OTP", 400, {
      message: "Admin phone number is not configured for this OTP channel",
    });
  }

  const code = generateOtpCode();

  await prisma.otpCode.create({
    data: {
      email: params.email,
      phone: params.phone || null,
      channel,
      purpose: params.purpose,
      codeHash: hashCode(code),
      expiresAt: getOtpExpiry(),
    },
  });

  const target = channel === "EMAIL" ? params.email : params.phone;
  const provider = getOtpProvider(channel);
  await provider.sendOtp({
    target,
    code,
    purpose: params.purpose,
    channel,
  });

  return {
    channel,
    maskedTarget:
      channel === "EMAIL" ? maskEmail(params.email) : maskPhone(params.phone),
  };
}

export async function loginAdmin(input: AdminLoginInput) {
  const email = input.email.trim().toLowerCase();
  const adminUser = await resolveAdminUser(email);

  const configuredEmail = process.env.ADMIN_LOGIN_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_LOGIN_PASSWORD;

  const dbHashMatches =
    Boolean(adminUser.passwordHash) &&
    hashPassword(input.password) === adminUser.passwordHash;
  const envPasswordMatches =
    !adminUser.passwordHash &&
    configuredEmail === email &&
    Boolean(configuredPassword) &&
    input.password === configuredPassword;

  if (!dbHashMatches && !envPasswordMatches) {
    throw new AppError("INVALID_ADMIN_CREDENTIALS", 401, {
      message: "Invalid admin email or password",
    });
  }

  const targetPhone =
    adminUser.phone || process.env.ADMIN_LOGIN_PHONE?.trim() || "";
  const challenge = await issueAdminOtp({
    email,
    phone: targetPhone,
    purpose: "ADMIN_LOGIN",
    requestedChannel: input.channel ?? "EMAIL",
  });

  return {
    otpRequired: true,
    email,
    ...challenge,
    user: sanitizeUser(adminUser),
  };
}

export async function resendAdminOtp(input: AdminResendOtpInput) {
  const email = input.email.trim().toLowerCase();
  const adminUser = await resolveAdminUser(email);
  const targetPhone =
    adminUser.phone || process.env.ADMIN_LOGIN_PHONE?.trim() || "";

  const challenge = await issueAdminOtp({
    email,
    phone: targetPhone,
    purpose: "ADMIN_LOGIN",
    requestedChannel: input.channel ?? "EMAIL",
  });

  return { otpRequired: true, email, ...challenge };
}

export async function verifyAdminLoginOtp(
  input: AdminVerifyOtpInput,
  meta: { userAgent?: string; ipAddress?: string }
) {
  const email = input.email.trim().toLowerCase();
  const adminUser = await resolveAdminUser(email);
  const maxAttempts = Number(process.env.OTP_MAX_ATTEMPTS ?? 5);

  const otpRecord = await prisma.otpCode.findFirst({
    where: {
      email,
      purpose: "ADMIN_LOGIN",
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) throw new AppError("OTP_NOT_FOUND", 400);
  if (otpRecord.expiresAt < new Date()) throw new AppError("OTP_EXPIRED", 400);
  if (otpRecord.attempts >= maxAttempts) throw new AppError("OTP_MAX_ATTEMPTS", 429);

  if (hashCode(input.otp.trim()) !== otpRecord.codeHash) {
    await prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError("OTP_INVALID", 400);
  }

  const sessionExpiresAt = new Date(
    Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
  );

  const session = await prisma.$transaction(async (tx) => {
    await tx.otpCode.update({
      where: { id: otpRecord.id },
      data: { consumedAt: new Date() },
    });
    return tx.userSession.create({
      data: {
        userId: adminUser.id,
        userAgent: meta.userAgent ?? null,
        ipAddress: meta.ipAddress ?? null,
        expiresAt: sessionExpiresAt,
      },
    });
  });

  const token = await signSessionToken({
    userId: adminUser.id,
    sessionId: session.id,
    role: adminUser.role,
  });

  await notifyAdminLogin({
    adminUserId: adminUser.id,
    adminName: adminUser.name ?? undefined,
    adminEmail: adminUser.email ?? email,
    adminPhone: adminUser.phone,
    channel: otpRecord.channel,
    ipAddress: meta.ipAddress,
    userAgent: meta.userAgent,
  });

  return { token, user: sanitizeUser(adminUser) };
}

export async function requestAdminPasswordReset(
  input: AdminForgotPasswordInput
) {
  const email = input.email.trim().toLowerCase();
  const adminUser = await resolveAdminUser(email);
  const targetPhone =
    adminUser.phone || process.env.ADMIN_LOGIN_PHONE?.trim() || "";

  const challenge = await issueAdminOtp({
    email,
    phone: targetPhone,
    purpose: "FORGOT_PASSWORD",
    requestedChannel: input.channel ?? "EMAIL",
  });

  return { email, ...challenge };
}

export async function resetAdminPassword(
  input: AdminResetPasswordInput,
  meta: { ipAddress?: string }
) {
  const email = input.email.trim().toLowerCase();
  const adminUser = await resolveAdminUser(email);
  const maxAttempts = Number(process.env.OTP_MAX_ATTEMPTS ?? 5);

  const otpRecord = await prisma.otpCode.findFirst({
    where: {
      email,
      purpose: "FORGOT_PASSWORD",
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otpRecord) throw new AppError("OTP_NOT_FOUND", 400);
  if (otpRecord.expiresAt < new Date()) throw new AppError("OTP_EXPIRED", 400);
  if (otpRecord.attempts >= maxAttempts) throw new AppError("OTP_MAX_ATTEMPTS", 429);

  if (hashCode(input.otp.trim()) !== otpRecord.codeHash) {
    await prisma.otpCode.update({
      where: { id: otpRecord.id },
      data: { attempts: { increment: 1 } },
    });
    throw new AppError("OTP_INVALID", 400);
  }

  await prisma.$transaction(async (tx) => {
    await tx.otpCode.update({
      where: { id: otpRecord.id },
      data: { consumedAt: new Date() },
    });
    await tx.user.update({
      where: { id: adminUser.id },
      data: { passwordHash: hashPassword(input.newPassword) },
    });
    await tx.userSession.updateMany({
      where: { userId: adminUser.id, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  });

  await notifyPasswordChanged({
    adminUserId: adminUser.id,
    adminEmail: adminUser.email ?? email,
    adminPhone: adminUser.phone,
    ipAddress: meta.ipAddress,
  });

  return { reset: true };
}
