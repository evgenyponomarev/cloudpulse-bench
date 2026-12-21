export interface ParsedLogStats {
  totalRequests: number;
  errorCount: number;
  byRoute: Record<string, number>;
  p95LatencyMs: number;
}

export function parseLogStream(ndjson: string): ParsedLogStats {
  const rawLines = ndjson.split("\n");
  const latencies: number[] = [];
  let totalRequests = 0;
  let errorCount = 0;
  const byRoute: Record<string, number> = {};

  for (const line of rawLines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    const rec = JSON.parse(trimmed) as { route: string; status: number; latencyMs: number };
    totalRequests += 1;
    if (rec.status >= 500) errorCount += 1;
    if (Object.hasOwn(byRoute, rec.route)) {
      byRoute[rec.route] += 1;
    } else {
      Object.defineProperty(byRoute, rec.route, { value: 1, writable: true, enumerable: true, configurable: true });
    }
    latencies.push(rec.latencyMs);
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
