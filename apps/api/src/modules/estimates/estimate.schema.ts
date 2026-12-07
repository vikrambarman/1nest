import { z } from "zod";

const estimateItemSchema = z
  .object({
    name: z.string().trim().min(1).max(255),
    description: z
      .string()
      .trim()
      .max(1000)
      .optional()
      .or(z.literal("")),
    type: z.enum(["MATERIAL", "LABOR", "SERVICE", "ADJUSTMENT"]),
    quantity: z.number().positive().max(100000),
    unitPrice: z.number().min(-10000000).max(10000000),
  })
  .superRefine((item, ctx) => {
    if (item.type !== "ADJUSTMENT" && item.unitPrice < 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Only adjustment items can have negative price",
        path: ["unitPrice"],
      });
    }
  });

export const createEstimateSchema = z.object({
  requestId: z.string().min(1),
  items: z.array(estimateItemSchema).min(1).max(100),
  discountAmount: z.number().min(0).max(10000000).default(0),
  taxRate: z.number().min(0).max(28).default(0),
  customerNote: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .or(z.literal("")),
  adminNote: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .or(z.literal("")),
  validUntil: z.preprocess((value) => {
    if (!value || value === "") return undefined;
    return new Date(String(value));
  }, z.date().optional()),
});

export type CreateEstimateInput = z.infer<typeof createEstimateSchema>;

export const rejectEstimateSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .or(z.literal("")),
});