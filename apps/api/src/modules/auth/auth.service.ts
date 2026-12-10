import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/errors";
import { hashCode } from "@/lib/hash";
import { signSessionToken } from "@/lib/jwt";
import { getOtpProvider } from "@/modules/auth/otp-provider";
import type { SendOtpInput, VerifyOtpInput } from "@/modules/auth/auth.schema";
import type { User } from "@1nest/db";
import type { AdminLoginInput } from "@/modules/auth/auth.schema";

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

function generateOtpCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

function getOtpExpiry(): Date {
  const minutes = Number(process.env.OTP_EXPIRY_MINUTES ?? 5);

  return new Date(Date.now() + minutes * 60 * 1000);
}

export async function sendOtp(input: SendOtpInput) {
  const phone = input.phone;

  const cooldownSeconds = Number(process.env.OTP_COOLDOWN_SECONDS ?? 60);
  const cooldownTime = new Date(Date.now() - cooldownSeconds * 1000);

  const recentOtp = await prisma.otpCode.findFirst({
    where: {
      phone,
      createdAt: {
        gte: cooldownTime,
      },
    },
    orderBy: { createdAt: "desc" },
  });

  if (recentOtp) {
    throw new AppError("OTP_COOLDOWN", 429, {
      message: "Please wait before requesting another OTP",
    });
  }

  const fixedDevOtp = process.env.OTP_FIXED_DEV;
  const code =
    process.env.NODE_ENV !== "production" && fixedDevOtp
      ? fixedDevOtp
      : generateOtpCode();

  await prisma.otpCode.create({
    data: {
      phone,
      codeHash: hashCode(code),
      expiresAt: getOtpExpiry(),
    },
  });

  const provider = getOtpProvider();
  await provider.sendOtp(phone, code);

  return {
    maskedPhone: maskPhone(phone),
    devCode:
      process.env.NODE_ENV !== "production" &&
        process.env.OTP_RETURN_DEV === "true"
        ? code
        : undefined,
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
      consumedAt: null,
    },
    orderBy: { createdAt: "desc" },
  });

  if (!otp) {
    throw new AppError("OTP_NOT_FOUND", 400);
  }

  if (otp.expiresAt < new Date()) {
    throw new AppError("OTP_EXPIRED", 400);
  }

  if (otp.attempts >= maxAttempts) {
    throw new AppError("OTP_MAX_ATTEMPTS", 429);
  }

  if (hashCode(input.code) !== otp.codeHash) {
    await prisma.otpCode.update({
      where: { id: otp.id },
      data: {
        attempts: {
          increment: 1,
        },
      },
    });

    throw new AppError("OTP_INVALID", 400);
  }

  const sessionExpiresAt = new Date(
    Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
  );

  const result = await prisma.$transaction(async (tx) => {
    await tx.otpCode.update({
      where: { id: otp.id },
      data: {
        consumedAt: new Date(),
      },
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
        data: {
          name: input.name,
        },
      });
    }

    await tx.serviceRequest.updateMany({
      where: {
        customerPhone: phone,
        userId: null,
      },
      data: {
        userId: user.id,
      },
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

  return {
    token,
    user: sanitizeUser(result.user),
  };
}

export async function revokeSession(sessionId: string) {
  await prisma.userSession.update({
    where: { id: sessionId },
    data: {
      revokedAt: new Date(),
    },
  });
}


export async function loginAdmin(
  input: AdminLoginInput,
  meta: {
    userAgent?: string;
    ipAddress?: string;
  }
) {
  const email = input.email.trim().toLowerCase();
  const configuredEmail = process.env.ADMIN_LOGIN_EMAIL?.trim().toLowerCase();
  const configuredPassword = process.env.ADMIN_LOGIN_PASSWORD;

  if (!configuredEmail || !configuredPassword) {
    throw new AppError("ADMIN_AUTH_NOT_CONFIGURED", 503, {
      message: "Admin login credentials are not configured",
    });
  }

  if (email !== configuredEmail || input.password !== configuredPassword) {
    throw new AppError("INVALID_ADMIN_CREDENTIALS", 401, {
      message: "Invalid admin email or password",
    });
  }

  const adminUser = await prisma.user.findFirst({
    where: {
      email,
      role: "ADMIN",
      status: "ACTIVE",
    },
  });

  if (!adminUser) {
    throw new AppError("ADMIN_ACCOUNT_NOT_FOUND", 403, {
      message: "Active admin user record not found",
    });
  }

  const sessionExpiresAt = new Date(
    Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000
  );

  const session = await prisma.userSession.create({
    data: {
      userId: adminUser.id,
      userAgent: meta.userAgent ?? null,
      ipAddress: meta.ipAddress ?? null,
      expiresAt: sessionExpiresAt,
    },
  });

  const token = await signSessionToken({
    userId: adminUser.id,
    sessionId: session.id,
    role: adminUser.role,
  });

  return {
    token,
    user: sanitizeUser(adminUser),
  };
}