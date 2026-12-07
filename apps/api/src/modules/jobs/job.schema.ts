import { z } from "zod";

export const createJobSchema = z.object({
  requestId: z.string().min(1),
  workerId: z.string().optional(),
  scheduledAt: z.preprocess((value) => {
    if (!value || value === "") return undefined;
    return new Date(String(value));
  }, z.date().optional()),
  notes: z.string().trim().max(1000).optional(),
});

export const assignJobSchema = z.object({
  workerId: z.string().min(1),
});

export const updateJobStatusSchema = z.object({
  status: z.enum([
    "ON_THE_WAY",
    "ARRIVED",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED",
  ]),
  note: z.string().trim().max(1000).optional(),
  cancellationReason: z.string().trim().max(500).optional(),
});