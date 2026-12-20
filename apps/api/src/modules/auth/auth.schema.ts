import { z } from "zod";
import { normalizeIndianPhone } from "@/lib/phone";

const phoneSchema = z.preprocess(
  (value) => normalizeIndianPhone(String(value ?? "")),
  z.string().regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number")
);

export const otpChannelSchema = z
  .enum(["EMAIL", "WHATSAPP", "SMS"])
  .default("EMAIL");

export const sendOtpSchema = z.object({
  phone: phoneSchema,
  email: z.string().trim().email().optional().or(z.literal("")),
  channel: z.enum(["EMAIL", "WHATSAPP", "SMS"]).optional(),
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: z.string().trim().length(6, "OTP must be 6 digits"),
  name: z.string().trim().min(2).max(120).optional().or(z.literal("")),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  channel: otpChannelSchema.optional(),
});

export const adminVerifyOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email"),
  otp: z.string().trim().length(6, "OTP must be 6 digits"),
  channel: otpChannelSchema.optional(),
});

export const adminResendOtpSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email"),
  channel: otpChannelSchema.optional(),
});

export const adminForgotPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email"),
  channel: otpChannelSchema.optional(),
});

export const adminResetPasswordSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email"),
  otp: z.string().trim().length(6, "OTP must be 6 digits"),
  newPassword: z.string().min(8, "New password must be at least 8 characters"),
});

export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;
export type AdminLoginInput = z.infer<typeof adminLoginSchema>;
export type AdminVerifyOtpInput = z.infer<typeof adminVerifyOtpSchema>;
export type AdminResendOtpInput = z.infer<typeof adminResendOtpSchema>;
export type AdminForgotPasswordInput = z.infer<typeof adminForgotPasswordSchema>;
export type AdminResetPasswordInput = z.infer<typeof adminResetPasswordSchema>;
