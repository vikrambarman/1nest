import { z } from "zod";
import { normalizeIndianPhone } from "@/lib/phone";

export const createWorkerSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.preprocess(
    (value) => normalizeIndianPhone(String(value ?? "")),
    z.string().regex(/^[6-9]\d{9}$/, "Enter a valid Indian mobile number")
  ),
});