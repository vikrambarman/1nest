export type OtpDeliveryChannel = "EMAIL" | "WHATSAPP" | "SMS" | "CONSOLE";

export type OtpPurpose = "CUSTOMER_LOGIN" | "ADMIN_LOGIN" | "FORGOT_PASSWORD";

export type SendOtpPayload = {
  target: string; // email or 10-digit Indian mobile number
  code: string;
  purpose: OtpPurpose;
  channel: OtpDeliveryChannel;
};

export interface OtpProvider {
  sendOtp: (payload: SendOtpPayload) => Promise<void>;
}

function getEmailCopy(purpose: OtpPurpose): {
  subject: string;
  heading: string;
  intro: string;
  footer: string;
  accent: string;
} {
  switch (purpose) {
    case "CUSTOMER_LOGIN":
      return {
        subject: "1nest Login OTP",
        heading: "1nest Sign-In Verification",
        intro: "Use this one-time code to sign in to your 1nest account:",
        footer:
          "Valid for 5 minutes. If you did not request this login, you can ignore this email.",
        accent: "#4f46e5",
      };
    case "FORGOT_PASSWORD":
      return {
        subject: "1nest Admin Password Reset OTP",
        heading: "1nest Admin Password Reset",
        intro: "Use this verification code to reset your admin password:",
        footer:
          "Valid for 5 minutes. All active admin sessions will be revoked after reset.",
        accent: "#b45309",
      };
    case "ADMIN_LOGIN":
    default:
      return {
        subject: "1nest Admin Login Verification OTP",
        heading: "1nest Admin Console Verification",
        intro: "Your one-time admin verification code is:",
        footer:
          "Valid for 5 minutes. Never share this code or console access with anyone.",
        accent: "#0f766e",
      };
  }
}

function resolveDltTemplateId(purpose: OtpPurpose): string | undefined {
  if (purpose === "FORGOT_PASSWORD") {
    return (
      process.env.FAST2SMS_DLT_RESET_OTP_ID ||
      process.env.FAST2SMS_DLT_LOGIN_OTP_ID
    );
  }
  if (purpose === "CUSTOMER_LOGIN") {
    return (
      process.env.FAST2SMS_DLT_CUSTOMER_OTP_ID ||
      process.env.FAST2SMS_DLT_LOGIN_OTP_ID
    );
  }
  return (
    process.env.FAST2SMS_DLT_LOGIN_OTP_ID ||
    process.env.FAST2SMS_DLT_CUSTOMER_OTP_ID
  );
}

function resolveWhatsAppTemplateId(purpose: OtpPurpose): string | undefined {
  if (purpose === "FORGOT_PASSWORD") {
    return (
      process.env.FAST2SMS_WA_RESET_OTP_ID ||
      process.env.FAST2SMS_WA_LOGIN_OTP_ID
    );
  }
  if (purpose === "CUSTOMER_LOGIN") {
    return (
      process.env.FAST2SMS_WA_CUSTOMER_OTP_ID ||
      process.env.FAST2SMS_WA_LOGIN_OTP_ID
    );
  }
  return (
    process.env.FAST2SMS_WA_LOGIN_OTP_ID ||
    process.env.FAST2SMS_WA_CUSTOMER_OTP_ID
  );
}

function normalizeIndianTarget(target: string): string {
  const digits = target.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) {
    return digits.slice(2);
  }
  return digits;
}

class ConsoleOtpProvider implements OtpProvider {
  async sendOtp({ target, code, purpose, channel }: SendOtpPayload): Promise<void> {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CONSOLE OTP provider is disabled in production");
    }
    console.log(`[DEV OTP][${channel}][${purpose}] target=${target} code=${code}`);
  }
}

class ResendEmailOtpProvider implements OtpProvider {
  async sendOtp({ target, code, purpose }: SendOtpPayload): Promise<void> {
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.EMAIL_FROM || "1nest <no-reply@1nest.in>";

    if (!apiKey) {
      throw new Error("RESEND_API_KEY is not configured for EMAIL OTP");
    }

    const copy = getEmailCopy(purpose);

    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [target],
        subject: copy.subject,
        html: `
          <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;padding:24px;border:1px solid #e5e7eb;border-radius:12px;">
            <h2 style="margin:0 0 8px;color:#111827;">${copy.heading}</h2>
            <p style="color:#4b5563;font-size:14px;">${copy.intro}</p>
            <div style="font-size:28px;font-weight:700;letter-spacing:6px;padding:14px 20px;background:#f3f4f6;border-radius:8px;text-align:center;color:${copy.accent};">
              ${code}
            </div>
            <p style="color:#6b7280;font-size:12px;margin-top:16px;">${copy.footer}</p>
          </div>
        `,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend email OTP failed (${res.status}): ${errText}`);
    }
  }
}

class Fast2SmsWhatsAppOtpProvider implements OtpProvider {
  async sendOtp({ target, code, purpose }: SendOtpPayload): Promise<void> {
    const apiKey = process.env.FAST2SMS_API_KEY;
    const messageId = resolveWhatsAppTemplateId(purpose);
    const phoneNumberId = process.env.FAST2SMS_WA_PHONE_NUMBER_ID;

    if (
      process.env.FAST2SMS_WHATSAPP_ENABLED !== "true" ||
      !apiKey ||
      !messageId ||
      !phoneNumberId
    ) {
      throw new Error(
        "Fast2SMS WhatsApp OTP is not enabled or template IDs are missing"
      );
    }

    const res = await fetch("https://www.fast2sms.com/dev/whatsapp", {
      method: "POST",
      headers: {
        authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message_id: messageId,
        phone_number_id: phoneNumberId,
        numbers: normalizeIndianTarget(target),
        variables_values: code,
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Fast2SMS WhatsApp OTP failed (${res.status}): ${errText}`);
    }
  }
}

class Fast2SmsDltOtpProvider implements OtpProvider {
  async sendOtp({ target, code, purpose }: SendOtpPayload): Promise<void> {
    const apiKey = process.env.FAST2SMS_API_KEY;
    const senderId = process.env.FAST2SMS_DLT_SENDER_ID;
    const messageId = resolveDltTemplateId(purpose);
    const entityId = process.env.FAST2SMS_DLT_ENTITY_ID;

    if (
      process.env.FAST2SMS_SMS_ENABLED !== "true" ||
      !apiKey ||
      !senderId ||
      !messageId
    ) {
      throw new Error(
        "Fast2SMS DLT SMS OTP is not enabled or DLT config is missing"
      );
    }

    const payload: Record<string, string> = {
      route: "dlt",
      sender_id: senderId,
      message: messageId,
      variables_values: code,
      numbers: normalizeIndianTarget(target),
      flash: "0",
    };

    if (entityId) {
      payload.entity_id = entityId;
    }

    const res = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        authorization: apiKey,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Fast2SMS DLT SMS OTP failed (${res.status}): ${errText}`);
    }
  }
}

export function getOtpProvider(channel?: OtpDeliveryChannel): OtpProvider {
  const active =
    channel ??
    ((process.env.OTP_MODE?.toUpperCase() as OtpDeliveryChannel) || "EMAIL");

  if (active === "CONSOLE") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("CONSOLE OTP provider is disabled in production");
    }
    return new ConsoleOtpProvider();
  }

  if (
    active === "EMAIL" &&
    process.env.FEATURE_EMAIL_NOTIFICATIONS === "true" &&
    Boolean(process.env.RESEND_API_KEY)
  ) {
    return new ResendEmailOtpProvider();
  }
  if (active === "WHATSAPP" && process.env.FAST2SMS_WHATSAPP_ENABLED === "true") {
    return new Fast2SmsWhatsAppOtpProvider();
  }
  if (active === "SMS" && process.env.FAST2SMS_SMS_ENABLED === "true") {
    return new Fast2SmsDltOtpProvider();
  }
  if (process.env.NODE_ENV !== "production") {
    return new ConsoleOtpProvider();
  }

  throw new Error(`OTP channel ${active} is not enabled in production`);
}
