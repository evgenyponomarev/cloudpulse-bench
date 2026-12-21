export class UnsafeUrlError extends Error {
  constructor(reason: string) {
    super(`Unsafe webhook URL: ${reason}`);
    this.name = "UnsafeUrlError";
  }
}

// BUG (Task 2): Only checks literal "localhost", misses non-http(s) schemes, 127.x, 10.x, 172.16-31.x,
// 192.168.x, 169.254.x (metadata), 100.64-127.x (CGNAT), 0.0.0.0, .local, and IPv6 ::1 / fc00:: / fe80:: / ::ffff:...
export function assertSafeOutboundUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new UnsafeUrlError("malformed URL");
  }
  if (parsed.hostname === "localhost") {
    throw new UnsafeUrlError("loopback host blocked");
  }
  return parsed;
}
