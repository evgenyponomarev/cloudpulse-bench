import { assertSafeOutboundUrl } from "./url-guard.js";

export interface HttpResponseLike {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export type TransportFn = (url: string, headers: Record<string, string>, body: string) => Promise<HttpResponseLike>;

export async function dispatchWebhook(
  initialUrl: string,
  headers: Record<string, string>,
  body: string,
  transport: TransportFn,
  maxRedirects = 3
): Promise<{ finalUrl: string; response: HttpResponseLike }> {
  let current = assertSafeOutboundUrl(initialUrl);
  let activeHeaders: Record<string, string> = { ...headers };

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const res = await transport(current.toString(), activeHeaders, body);
    if (res.status >= 300 && res.status < 400) {
      const loc = Object.entries(res.headers).find(([name]) => name.toLowerCase() === "location")?.[1];
      if (!loc) return { finalUrl: current.toString(), response: res };
      if (hop === maxRedirects) throw new Error("Too many webhook redirects");
      const target = assertSafeOutboundUrl(new URL(loc, current).toString());
      if (target.origin !== current.origin) {
        activeHeaders = Object.fromEntries(Object.entries(activeHeaders).filter(([name]) =>
          !["authorization", "x-internal-token", "cookie"].includes(name.toLowerCase())
        ));
      }
      current = target;
      continue;
    }
    return { finalUrl: current.toString(), response: res };
  }
  throw new Error("Redirect loop");
}
