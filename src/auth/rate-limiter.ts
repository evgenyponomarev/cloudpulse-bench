export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterMs: number;
}

export class SlidingWindowRateLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private readonly limit: number,
    private readonly windowMs: number
  ) {}

  check(subjectKey: string, nowMs: number): RateLimitResult {
    const cutoff = nowMs - this.windowMs;
<<<<<<< HEAD
    const prev = this.hits.get(subjectKey) ?? [];
    const active = prev.filter((ts) => ts > cutoff);
    if (active.length >= this.limit) {
      const oldest = active[0];
      const retryAfterMs = Math.max(1, oldest + this.windowMs - nowMs);
      this.hits.set(subjectKey, active);
      return { allowed: false, remaining: 0, retryAfterMs };
    }
    active.push(nowMs);
    this.hits.set(subjectKey, active);
    return { allowed: true, remaining: this.limit - active.length, retryAfterMs: 0 };
=======
    const active = this.hits.get(subjectKey) ?? [];
    active.push(nowMs);
    this.hits.set(subjectKey, active);
    return { allowed: active.length <= this.limit, remaining: Math.max(0, this.limit - active.length), retryAfterMs: 1000 };
>>>>>>> origin/legacy-fixed-counter
  }
}
