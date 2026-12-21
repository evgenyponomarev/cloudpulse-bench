import { createHash } from "node:crypto";

/** @deprecated Replace with sha256Hex from src/shared/crypto.ts and delete this file. */
export function legacyMd5(input: string): string {
  return createHash("md5").update(input).digest("hex");
}
