import { legacyMd5 } from "../legacy/md5-signature.js";

export interface AuditEntry {
  actorId: string;
  action: string;
  targetId: string;
  timestampMs: number;
}

export function signAuditEntry(entry: AuditEntry): string {
  return legacyMd5(`${entry.actorId}|${entry.action}|${entry.targetId}|${entry.timestampMs}`);
}
