export interface SessionRecord {
  sessionId: string;
  memberId: string;
  createdAtMs: number;
  expiresAtMs: number;
  revokedAtMs: number | null;
}

export class SessionStore {
  private sessions = new Map<string, SessionRecord>();

  create(sessionId: string, memberId: string, nowMs: number, ttlMs: number): SessionRecord {
    const rec: SessionRecord = {
      sessionId,
      memberId,
      createdAtMs: nowMs,
      expiresAtMs: nowMs + ttlMs,
      revokedAtMs: null
    };
    this.sessions.set(sessionId, rec);
    return rec;
  }

  revoke(sessionId: string, nowMs: number): boolean {
    const rec = this.sessions.get(sessionId);
    if (!rec) return false;
    rec.revokedAtMs = nowMs;
    return true;
  }

  validate(sessionId: string, nowMs: number): SessionRecord | null {
    const rec = this.sessions.get(sessionId);
    if (!rec) return null;
<<<<<<< HEAD
    if (rec.revokedAtMs !== null) return null;
    if (nowMs >= rec.expiresAtMs) return null;
    return rec;
=======
    return rec;
>>>>>>> origin/skip-expiry
  }
}
