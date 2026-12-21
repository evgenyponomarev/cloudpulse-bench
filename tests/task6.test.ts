import { describe, expect, it } from "vitest";
import { SlidingWindowRateLimiter } from "../src/auth/rate-limiter.js";
import { SessionStore } from "../src/auth/session.js";

describe("Task 6: Sliding-window rate limiter & session expiry/revocation", () => {
  it("enforces sliding window limits and computes accurate retryAfterMs", () => {
    const limiter = new SlidingWindowRateLimiter(3, 1000);
    expect(limiter.check("u1", 100)).toEqual({ allowed: true, remaining: 2, retryAfterMs: 0 });
    expect(limiter.check("u1", 250)).toEqual({ allowed: true, remaining: 1, retryAfterMs: 0 });
    expect(limiter.check("u1", 400)).toEqual({ allowed: true, remaining: 0, retryAfterMs: 0 });
    expect(limiter.check("u1", 600)).toEqual({ allowed: false, remaining: 0, retryAfterMs: 500 });
    // At t=1101, the t=100 hit slid out of the 1000ms window
    expect(limiter.check("u1", 1101)).toEqual({ allowed: true, remaining: 0, retryAfterMs: 0 });
  });

  it("rejects expired or revoked sessions", () => {
    const store = new SessionStore();
    store.create("s1", "m1", 1000, 5000);
    expect(store.validate("s1", 5999)?.memberId).toBe("m1");
    expect(store.validate("s1", 6000)).toBeNull();

    store.create("s2", "m2", 1000, 5000);
    store.revoke("s2", 2000);
    expect(store.validate("s2", 2001)).toBeNull();
  });
});
