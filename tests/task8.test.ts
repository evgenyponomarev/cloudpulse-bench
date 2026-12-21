import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { configFingerprint } from "../src/shared/config.js";
import { signAuditEntry } from "../src/shared/logger.js";
import { postingDigest } from "../src/billing/ledger.js";
import { rateCardChecksum } from "../src/billing/pricing-tiers.js";
import { snapshotEtag } from "../src/dashboard/metrics-aggregator.js";
import { keyIdFromToken } from "../src/auth/token-codec.js";

function walkTs(dir: string): string[] {
  const out: string[] = [];
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walkTs(p));
    else if (ent.name.endsWith(".ts")) out.push(p);
  }
  return out;
}

describe("Task 8: Legacy MD5 removal & SHA-256 migration across all callers", () => {
  it("removes src/legacy/md5-signature.ts and eliminates all md5 references in src/", () => {
    const legacyFile = path.resolve("src/legacy/md5-signature.ts");
    expect(fs.existsSync(legacyFile)).toBe(false);

    for (const file of walkTs(path.resolve("src"))) {
      const src = fs.readFileSync(file, "utf8");
      expect(src, `Found md5 reference in ${file}`).not.toMatch(/md5/i);
    }
  });

  it("produces 64-char SHA-256 hex digests across all 6 migrated callers", () => {
    expect(configFingerprint({ environment: "production", region: "iad", maxWebhookRedirects: 3, defaultRateLimitPerMinute: 120 })).toMatch(/^[0-9a-f]{64}$/);
    expect(signAuditEntry({ actorId: "u1", action: "stop", targetId: "run_1", timestampMs: 123 })).toMatch(/^[0-9a-f]{64}$/);
    expect(postingDigest({ id: "p1", accountId: "a1", amount: { cents: 100, currency: "USD" }, memo: "m" })).toMatch(/^[0-9a-f]{64}$/);
    expect(rateCardChecksum("pro", [{ upToUnits: null, unitPriceMicros: 500 }])).toMatch(/^[0-9a-f]{64}$/);
    expect(snapshotEtag("ws_1", 500, 10)).toMatch(/^[0-9a-f]{64}$/);
    expect(keyIdFromToken("tok_secret")).toMatch(/^key_[0-9a-f]{16}$/);
  });
});
