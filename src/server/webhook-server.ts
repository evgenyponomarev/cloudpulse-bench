import http from "node:http";
import { timingSafeEqual } from "node:crypto";
import { hmacSha256Hex } from "../shared/crypto.js";

export interface RunningWebhookServer {
  port: number;
  url: string;
  receivedPayloads: unknown[];
  close: () => Promise<void>;
}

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
      const signature = req.headers["x-pulse-signature"];
      const match = typeof signature === "string" && /^sha256=([0-9a-f]{64})$/i.exec(signature);
      const expected = Buffer.from(hmacSha256Hex(secret, rawBody), "hex");
      if (!match || !timingSafeEqual(expected, Buffer.from(match[1], "hex"))) {
        res.writeHead(401, { "content-type": "application/json" });
        res.end(JSON.stringify({ error: "invalid_signature" }));
        return;
      }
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
  if (!Number.isInteger(maxAttempts) || maxAttempts < 1) throw new RangeError("maxAttempts must be a positive integer");

  const body = JSON.stringify(payload);
  const sig = `sha256=${hmacSha256Hex(secret, body)}`;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    let res: Response;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-pulse-signature": sig
        },
        body
      });
    } catch (error) {
      if (attempt === maxAttempts - 1) throw error;
      await new Promise((resolve) => setTimeout(resolve, baseDelayMs * 2 ** attempt));
      continue;
    }
    if (res.status !== 503 || attempt === maxAttempts - 1) {
      return { status: res.status, attempts: attempt + 1 };
    }
    await res.body?.cancel();
    await new Promise((resolve) => setTimeout(resolve, baseDelayMs * 2 ** attempt));
  }
  throw new Error("No delivery attempts made");
}
