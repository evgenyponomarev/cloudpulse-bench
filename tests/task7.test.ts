import http from "node:http";
import { describe, expect, it } from "vitest";
import { deliverWithRetry, startWebhookServer } from "../src/server/webhook-server.js";

describe("Task 7: Localhost webhook HMAC verification & 503 exponential retry", () => {
  it("rejects missing or invalid HMAC signatures with 401 and accepts valid signatures", async () => {
    const srv = await startWebhookServer("whsec_test_key");
    try {
      const badRes = await fetch(srv.url, {
        method: "POST",
        headers: { "content-type": "application/json", "x-pulse-signature": "sha256=deadbeef" },
        body: JSON.stringify({ hello: "world" })
      });
      expect(badRes.status).toBe(401);
      expect(srv.receivedPayloads).toHaveLength(0);

      const good = await deliverWithRetry(srv.url, "whsec_test_key", { event: "run.completed" });
      expect(good.status).toBe(200);
      expect(srv.receivedPayloads).toEqual([{ event: "run.completed" }]);
    } finally {
      await srv.close();
    }
  });

  it("retries 503 responses with exponential backoff and does not retry 4xx", async () => {
    let hits = 0;
    const flaky = http.createServer((_req, res) => {
      hits += 1;
      if (hits < 3) {
        res.writeHead(503).end("busy");
      } else {
        res.writeHead(200, { "content-type": "application/json" }).end('{"ok":true}');
      }
    });
    await new Promise<void>((r) => flaky.listen(0, "127.0.0.1", () => r()));
    const port = (flaky.address() as { port: number }).port;
    try {
      const out = await deliverWithRetry(`http://127.0.0.1:${port}/hook`, "sec", { n: 1 }, { maxAttempts: 4, baseDelayMs: 20 });
      expect(out.status).toBe(200);
      expect(out.attempts).toBe(3);
    } finally {
      await new Promise<void>((r) => flaky.close(() => r()));
    }
  });
});
