export class UnsafeUrlError extends Error {
  constructor(reason: string) {
    super(`Unsafe webhook URL: ${reason}`);
    this.name = "UnsafeUrlError";
  }
}

function isBlockedIpv4(host: string): boolean {
  const octets = host.split(".").map(Number);
  if (octets.length !== 4 || octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [a, b, c, d] = octets;
  return (a === 0 && b === 0 && c === 0 && d === 0) || a === 127 || a === 10 ||
    (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) ||
    (a === 169 && b === 254) || (a === 100 && b >= 64 && b <= 127);
}

export function assertSafeOutboundUrl(rawUrl: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new UnsafeUrlError("malformed URL");
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new UnsafeUrlError("protocol blocked");
  }
  const host = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (host === "localhost" || host.endsWith(".localhost") || host === "local" ||
      host.endsWith(".local") || isBlockedIpv4(host)) {
    throw new UnsafeUrlError("internal host blocked");
  }
  if (host.startsWith("[") && host.endsWith("]")) {
    const ip = host.slice(1, -1);
    const first = parseInt(ip.split(":")[0] || "0", 16);
    const mapped = /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(ip);
    const mappedIpv4 = mapped && [parseInt(mapped[1], 16) >> 8, parseInt(mapped[1], 16) & 255,
      parseInt(mapped[2], 16) >> 8, parseInt(mapped[2], 16) & 255].join(".");
    if (ip === "::" || ip === "::1" || (first & 0xfe00) === 0xfc00 ||
        (first & 0xffc0) === 0xfe80 || (mappedIpv4 && isBlockedIpv4(mappedIpv4))) {
      throw new UnsafeUrlError("internal host blocked");
    }
  }
  return parsed;
}
