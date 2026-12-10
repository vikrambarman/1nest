import { z } from "zod";
import { normalizeIndianPhone } from "@/lib/phone";

const phoneSchema = z.preprocess(
  (value) => normalizeIndianPhone(String(value ?? "")),
  z.string().regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number")
);

export const sendOtpSchema = z.object({
  phone: phoneSchema,
});

export const verifyOtpSchema = z.object({
  phone: phoneSchema,
  code: z.string().trim().length(6, "OTP must be 6 digits"),
  name: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .optional()
    .or(z.literal("")),
});


export const adminLoginSchema = z.object({
  email: z.string().trim().email("Enter a valid admin email"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export type AdminLoginInput = z.infer<typeof adminLoginSchema>;

export type SendOtpInput = z.infer<typeof sendOtpSchema>;
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;