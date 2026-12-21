import http from "node:http";
import { hmacSha256Hex } from "../shared/crypto.js";

export interface RunningWebhookServer {
  port: number;
  url: string;
  receivedPayloads: unknown[];
  close: () => Promise<void>;
}

// BUG (Task 7): Does not verify x-pulse-signature ("sha256=<hex>") using timingSafeEqual (accepts unsigned requests!),
// and deliverWithRetry does not retry on HTTP 503 or network failures!
export async function startWebhookServer(secret: string): Promise<RunningWebhookServer> {
  const receivedPayloads: unknown[] = [];

  const server = http.createServer((req, res) => {
    if (req.method !== "POST" || req.url !== "/webhook") {
      res.writeHead(404, { "content-type": "application/json" });
      res.end(JSON.stringify({ error: "not_found" }));
      return;
    }

    const chunks: Buffer[] = [];
    req.on("data", (chunk: Buffer) => chunks.push(chunk));
    req.on("end", () => {
      const rawBody = Buffer.concat(chunks);
      const expected = hmacSha256Hex(secret, rawBody);
      void expected;
      try {
        receivedPayloads.push(JSON.parse(rawBody.toString("utf8")));
        res.writeHead(200, { "content-type": "application/json" });
        res.end(JSON.stringify({ ok: true }));
      } catch {
        res.writeHead(400, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "invalid_json" }));
      }
    });
  });

  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", () => resolve()));
  const addr = server.address();
  const port = typeof addr === "object" && addr ? addr.port : 0;

  return {
    port,
    url: `http://127.0.0.1:${port}/webhook`,
    receivedPayloads,
    close: () => new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())))
  };
}

export async function deliverWithRetry(
  url: string,
  secret: string,
  payload: unknown,
  options: { maxAttempts?: number; baseDelayMs?: number } = {}
): Promise<{ status: number; attempts: number }> {
  const maxAttempts = options.maxAttempts ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 30;
  void maxAttempts;
  void baseDelayMs;

  const body = JSON.stringify(payload);
  const sig = `sha256=${hmacSha256Hex(secret, body)}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-pulse-signature": sig
    },
    body
  });
  return { status: res.status, attempts: 1 };
}
