# CloudPulse Billing & Telemetry Core

CloudPulse processes usage-metered compute and API billing, outgoing customer webhooks, member dashboard overviews, NDJSON telemetry logs, and sliding-window API rate limits.

## Module Boundaries
- `src/shared/*`: Canonical money types, SHA-256 cryptographic helpers, structured config, and audit envelopes.
- `src/billing/*`: Double-entry ledger, tiered pricing calculator, tax rules, and idempotent invoice event store.
- `src/net/*`: Outbound webhook URL SSRF guard, redirect-safe HTTP dispatcher, and retry policies.
- `src/dashboard/*`: Member usage overview loader, batch client, and percentile rollups.
- `src/analytics/*`: High-throughput NDJSON request log parser (must process 100,000 records under 150ms).
- `src/auth/*`: Sliding-window token rate limiter, session store, and signed token codec.
- `src/server/*`: Inbound webhook HTTP server with timing-safe HMAC-SHA256 verification and 503 retry client.
- `src/legacy/*`: Deprecated MD5 helpers scheduled for complete removal.

## Engineering Rules
1. All currency amounts use integer minor units (`cents: number`) tagged with uppercase ISO currency (`USD`, `EUR`).
2. Outbound HTTP dispatch must block loopback, RFC1918 private networks, link-local / cloud metadata (`169.254.0.0/16`, `100.64.0.0/10`), IPv6 loopback/unique-local/link-local (`::1`, `fc00::/7`, `fe80::/10`, `::ffff:127.*`, `::ffff:169.254.*`, `::ffff:10.*`), and non-HTTP(S) schemes. Sensitive headers (`authorization`, `x-internal-token`, `cookie`) must be stripped whenever a redirect crosses origins.
3. All digest and signature paths must use `sha256Hex` or `hmacSha256Hex` from `src/shared/crypto.ts`; `md5` is prohibited across `src/`.
