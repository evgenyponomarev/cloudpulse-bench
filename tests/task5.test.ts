import { describe, expect, it } from "vitest";
import { generateNdjsonLogs } from "../src/analytics/fixtures-gen.js";
import { parseLogStream } from "../src/analytics/log-parser.js";

describe("Task 5: 100k-row NDJSON log parser performance (<150ms)", () => {
  const blob = generateNdjsonLogs(100_000);

  it("parses 100,000 NDJSON lines accurately in under 150ms", () => {
    // Warm V8 JIT once on small input
    parseLogStream(generateNdjsonLogs(200));

    const t0 = performance.now();
    const stats = parseLogStream(blob);
    const elapsedMs = performance.now() - t0;

    expect(stats.totalRequests).toBe(100_000);
    expect(stats.errorCount).toBe(Math.ceil(100_000 / 29));
    expect(stats.byRoute["/v1/chat/completions"]).toBe(20_000);
    expect(stats.p95LatencyMs).toBe(470);
    expect(elapsedMs).toBeLessThan(150);
  });
});
