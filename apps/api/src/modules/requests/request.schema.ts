import { z } from "zod";
import { normalizeIndianPhone } from "@/lib/phone";

export const createRequestSchema = z.object({
  serviceSlug: z.string().min(1),
  source: z
    .enum(["WEB", "APP", "WHATSAPP", "CALL", "ADMIN", "IVR"])
    .default("WEB"),
  customer: z.object({
    name: z.string().trim().min(2).max(120),
    phone: z.preprocess(
      (value) => normalizeIndianPhone(String(value ?? "")),
      z.string().regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number")
    ),
    email: z
      .string()
      .email()
      .optional()
      .or(z.literal("")),
    address: z
      .string()
      .trim()
      .max(500)
      .optional()
      .or(z.literal("")),
    lat: z.coerce.number().min(-90).max(90).optional().nullable(),
    lng: z.coerce.number().min(-180).max(180).optional().nullable(),
    savedAddressId: z.string().trim().optional().or(z.literal("")),
    preferredAt: z.preprocess((value) => {
      if (!value || value === "") return undefined;
      return new Date(String(value));
    }, z.date().optional()),
  }),
  notes: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .or(z.literal("")),
  formData: z.record(z.string(), z.unknown()).default({}),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;