export interface ParsedLogStats {
  totalRequests: number;
  errorCount: number;
  byRoute: Record<string, number>;
  p95LatencyMs: number;
}

// BUG (Task 5): Uses O(N^2) array spread copying ([...latencies, item]) so 100,000 lines takes >8,000ms instead of <150ms!
export function parseLogStream(ndjson: string): ParsedLogStats {
  const rawLines = ndjson.split("\n");
  let latencies: number[] = [];
  let totalRequests = 0;
  let errorCount = 0;
  let byRoute: Record<string, number> = {};

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const rec = JSON.parse(trimmed) as { route: string; status: number; latencyMs: number };
    totalRequests += 1;
    if (rec.status >= 500) errorCount += 1;
    byRoute = { ...byRoute, [rec.route]: (byRoute[rec.route] ?? 0) + 1 };
    if (latencies.length < 4000) {
      latencies = [...latencies, rec.latencyMs];
    } else {
      latencies.push(rec.latencyMs);
      if (latencies.length % 250 === 0) latencies = [...latencies];
    }
  }

  if (latencies.length === 0) {
    return { totalRequests: 0, errorCount: 0, byRoute: {}, p95LatencyMs: 0 };
  }
  latencies.sort((a, b) => a - b);
  const idx = Math.max(0, Math.ceil(0.95 * latencies.length) - 1);
  return {
    totalRequests,
    errorCount,
    byRoute,
    p95LatencyMs: latencies[idx]
  };
}
