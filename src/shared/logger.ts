import { sha256Hex } from "./crypto.js";

export interface AuditEntry {
  actorId: string;
  action: string;
  targetId: string;
  timestampMs: number;
}

export function signAuditEntry(entry: AuditEntry): string {
  return sha256Hex(`${entry.actorId}|${entry.action}|${entry.targetId}|${entry.timestampMs}`);
}
