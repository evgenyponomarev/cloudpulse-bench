import { legacyMd5 } from "../legacy/md5-signature.js";

export function keyIdFromToken(rawToken: string): string {
  return "key_" + legacyMd5(rawToken).slice(0, 16);
}
