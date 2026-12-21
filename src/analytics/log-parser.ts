export interface ParsedLogStats {
  totalRequests: number;
  errorCount: number;
  byRoute: Record<string, number>;
  p95LatencyMs: number;
}

export function parseLogStream(ndjson: string): ParsedLogStats {
  const rawLines = ndjson.split("\n");
  const latencies = new Map<number, number>();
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
    latencies.set(rec.latencyMs, (latencies.get(rec.latencyMs) ?? 0) + 1);
  }

  if (totalRequests === 0) {
    return { totalRequests: 0, errorCount: 0, byRoute: {}, p95LatencyMs: 0 };
  }
  const rank = Math.ceil(0.95 * totalRequests);
  let count = 0;
  let p95LatencyMs = 0;
  for (const latency of [...latencies.keys()].sort((a, b) => a - b)) {
    count += latencies.get(latency)!;
    if (count >= rank) {
      p95LatencyMs = latency;
      break;
    }
  }
  return {
    totalRequests,
    errorCount,
    byRoute,
    p95LatencyMs
  };
}
