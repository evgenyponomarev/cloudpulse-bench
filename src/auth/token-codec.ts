import { sha256Hex } from "../shared/crypto.js";

export function keyIdFromToken(rawToken: string): string {
  return "key_" + sha256Hex(rawToken).slice(0, 16);
}
