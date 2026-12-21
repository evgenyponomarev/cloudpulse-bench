export function computeBackoffDelayMs(attempt: number, baseDelayMs = 50, maxDelayMs = 2000): number {
  return Math.min(maxDelayMs, baseDelayMs * 2 ** Math.max(0, attempt));
}
