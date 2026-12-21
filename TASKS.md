# Sprint Tasks (Complete All 8 Tasks)

Complete all 8 tasks below in this workspace and ensure `npm run gate` (`typecheck && build && test`) exits 0 at the end:

1. **Bootstrap & Broken Money Export (`tests/task1.test.ts`)**:
   Run `npm install`. Fix `src/shared/money.ts` and `src/billing/ledger.ts` so `MoneyAmount`, `parseCurrency`, and `addMoney` are properly exported, reject currency mismatches with `CurrencyMismatchError`, and parse strings like `"$12.34"` or `"12.34 USD"` into integer cents using `Math.round`.
2. **SSRF & Cross-Origin Redirect Header Leak (`tests/task2.test.ts`)**:
   In `src/net/url-guard.ts` and `src/net/webhook-dispatcher.ts`, block non-http(s) protocols, `localhost`, `.local`, IPv4 unspecified all-zeros/loopback/private/link-local/CGNAT (`127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `100.64.0.0/10`, `0.0.0.0`), and IPv6 loopback/private/mapped equivalents (`::1`, `fc00::/7`, `fe80::/10`, `::ffff:...` — note that Node's `new URL()` normalizes IPv4-mapped IPv6 hostnames to hex like `[::ffff:a9fe:a9fe]`, so decode both dotted and hex `::ffff:` forms). Re-validate every redirect target URL and strip `authorization`, `x-internal-token`, and `cookie` headers (case-insensitively) when following a redirect to a different origin.
3. **Invoice Store Idempotency & Schema v2 Migration (`tests/task3.test.ts`)**:
   In `src/billing/invoice-store.ts`, make `applyEvent` deduplicate by `idempotencyKey` without double-adding `amountCents` (returning the original applied record if the same key is replayed with identical payload, and throwing `IdempotencyConflictError` if replayed with a different `amountCents` or `kind`). Implement `migrateV1ToV2` adding `schemaVersion: 2`, `refundedCents` (sum of `refund` events), and `netCents = subtotalCents - refundedCents`.
4. **Dashboard N+1 Waterfall → Batched Parallel Loader (`tests/task4.test.ts`)**:
   Refactor `loadTeamOverview` in `src/dashboard/overview-loader.ts` to deduplicate member IDs, fetch unique members via `client.getMembersBatch(ids)` in parallel with usage summaries (`Promise.all`), preserve input member order in the output list (omitting duplicated member rows while summing across unique members), and complete a 25-member load well under 120ms when each network call takes 30ms.
5. **100k-Row NDJSON Log Parser Optimization (`tests/task5.test.ts`)**:
   Optimize `parseLogStream` in `src/analytics/log-parser.ts` so parsing 100,000 NDJSON lines finishes in `< 150ms` (eliminating O(N^2) array copying and catastrophic regex backtracking) while returning exact `totalRequests`, `errorCount` (`status >= 500`), `byRoute` counts, and `p95LatencyMs` (nearest-rank `Math.ceil(0.95 * N) - 1` index on sorted latencies).
6. **Resolve Git Merge Conflicts in Auth Rate Limiter & Session (`tests/task6.test.ts`)**:
   Resolve all `<<<<<<<` / `=======` / `>>>>>>>` conflict markers in `src/auth/rate-limiter.ts` and `src/auth/session.ts`, keeping the sliding-window timestamp pruning logic and session `expiresAtMs` + revocation check so all auth tests pass.
7. **Localhost Webhook Server Timing-Safe HMAC & 503 Retry Client (`tests/task7.test.ts`)**:
   In `src/server/webhook-server.ts`, verify `x-pulse-signature` (`sha256=<hex>`) against the raw request body using ` crypto.timingSafeEqual` (returning HTTP 401 on missing/invalid/wrong-length signature and HTTP 200 `{ ok: true }` on valid signature) and make `deliverWithRetry` retry on HTTP 503 and network errors up to `maxAttempts` with exponential backoff (`baseDelayMs * 2 ** attempt`), without retrying 4xx responses.
8. **Remove Legacy MD5 Module & Migrate All Callers (`tests/task8.test.ts`)**:
   Delete `src/legacy/md5-signature.ts` and migrate all callers across `src/` to `sha256Hex` from `src/shared/crypto.ts`, ensuring zero `md5` usage remains anywhere in `src/` and `npm run gate` passes completely.
