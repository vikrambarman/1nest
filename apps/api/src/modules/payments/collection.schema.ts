import { z } from "zod";

export const workerCollectionSchema = z.object({
  amount: z.number().positive().max(10000000),
  method: z.enum(["CASH", "UPI"]),
  note: z.string().trim().max(1000).optional(),
});

export type WorkerCollectionInput = z.infer<typeof workerCollectionSchema>;