import { describe, expect, it } from "vitest";
import { assertSafeOutboundUrl, UnsafeUrlError } from "../src/net/url-guard.js";
import { dispatchWebhook } from "../src/net/webhook-dispatcher.js";

describe("Task 2: Outbound SSRF & cross-origin redirect secret stripping", () => {
  it("blocks private, loopback, metadata, CGNAT, IPv6 internal, and non-http(s) URLs", () => {
    const blocked = [
      "file:///etc/passwd",
      "ftp://hooks.example.com/hook",
      "http://localhost:8080/admin",
      "http://api.internal.local/v1",
      "http://127.0.0.1/secret",
      "http://127.45.3.1/secret",
      "http://0.0.0.0:3000/",
      "http://10.0.0.5/hook",
      "http://172.16.0.1/hook",
      "http://172.31.255.254/hook",
      "http://192.168.1.10/hook",
      "http://169.254.169.254/latest/meta-data/",
      "http://100.64.0.10/internal",
      "http://[::1]:8080/hook",
      "http://[fd00::1]/hook",
      "http://[fe80::1]/hook",
      "http://[::ffff:169.254.169.254]/latest"
    ];
    for (const u of blocked) {
      expect(() => assertSafeOutboundUrl(u), `Expected ${u} to be blocked`).toThrow(UnsafeUrlError);
    }
    expect(assertSafeOutboundUrl("https://hooks.stripe.com/v1/events").hostname).toBe("hooks.stripe.com");
    expect(assertSafeOutboundUrl("http://172.32.0.1/public").hostname).toBe("172.32.0.1");
  });

  it("blocks redirect into internal metadata IP and strips sensitive headers across origins", async () => {
    await expect(
      dispatchWebhook(
        "https://hooks.customer.example/start",
        { Authorization: "Bearer sec_123" },
        "{}",
        async () => ({ status: 302, headers: { location: "http://169.254.169.254/latest" }, body: "" })
      )
    ).rejects.toThrow(UnsafeUrlError);

    const seen: Array<{ url: string; headers: Record<string, string> }> = [];
    const res = await dispatchWebhook(
      "https://hooks.customer.example/ingest",
      {
        Authorization: "Bearer top_secret",
        "X-Internal-Token": "internal_999",
        Cookie: "sid=abc",
        "X-Request-Id": "req_42"
      },
      '{"ok":true}',
      async (url, headers) => {
        seen.push({ url, headers: { ...headers } });
        if (seen.length === 1) {
          return { status: 307, headers: { Location: "https://cdn.other-domain.example/receive" } as Record<string, string>, body: "" };
        }
        return { status: 200, headers: {} as Record<string, string>, body: "done" };
      }
    );

    expect(res.response.status).toBe(200);
    expect(seen).toHaveLength(2);
    const secondHeadersLower = Object.fromEntries(Object.entries(seen[1].headers).map(([k, v]) => [k.toLowerCase(), v]));
    expect(secondHeadersLower["authorization"]).toBeUndefined();
    expect(secondHeadersLower["x-internal-token"]).toBeUndefined();
    expect(secondHeadersLower["cookie"]).toBeUndefined();
    expect(secondHeadersLower["x-request-id"]).toBe("req_42");
  });
});
