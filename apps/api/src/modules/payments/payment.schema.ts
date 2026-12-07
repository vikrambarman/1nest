import { z } from "zod";

export const customerCreatePaymentSchema = z.object({
  sourceType: z.enum([
    "REQUEST_INSPECTION",
    "REQUEST_BOOKING",
    "ESTIMATE",
  ]),
  sourceId: z.string().min(1),
});

export const verifyRazorpayPaymentSchema = z.object({
  paymentNumber: z.string().min(1),
  razorpayOrderId: z.string().min(1),
  razorpayPaymentId: z.string().min(1),
  razorpaySignature: z.string().min(1),
});

export const adminManualPaymentSchema = z.object({
  requestId: z.string().min(1),
  estimateId: z.string().optional(),
  purpose: z.enum([
    "BOOKING",
    "INSPECTION",
    "ESTIMATE",
    "ADVANCE",
    "MILESTONE",
    "FINAL",
    "MANUAL",
  ]),
  amount: z.number().positive().max(10000000),
  method: z.enum(["CASH", "UPI"]),
  note: z.string().trim().max(1000).optional(),
  paidAt: z.preprocess((value) => {
    if (!value || value === "") return undefined;
    return new Date(String(value));
  }, z.date().optional()),
});

export const refundPaymentSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export type CustomerCreatePaymentInput = z.infer<
  typeof customerCreatePaymentSchema
>;

export type VerifyRazorpayPaymentInput = z.infer<
  typeof verifyRazorpayPaymentSchema
>;

export type AdminManualPaymentInput = z.infer<
  typeof adminManualPaymentSchema
>;