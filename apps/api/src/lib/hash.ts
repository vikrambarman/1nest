import { createHash } from "crypto";

export function hashCode(value: string): string {
  const secret = process.env.JWT_SECRET ?? "";

  return createHash("sha256")
    .update(`${value}:${secret}`)
    .digest("hex");
}