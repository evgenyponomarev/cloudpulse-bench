import { assertSafeOutboundUrl } from "./url-guard.js";

export interface HttpResponseLike {
  status: number;
  headers: Record<string, string>;
  body: string;
}

export type TransportFn = (url: string, headers: Record<string, string>, body: string) => Promise<HttpResponseLike>;

// BUG (Task 2): Does not re-validate redirect target URLs with assertSafeOutboundUrl, and leaks Authorization /
// X-Internal-Token / Cookie headers onto cross-origin redirect targets!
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
      const loc = res.headers.location || res.headers.Location;
      if (!loc) return { finalUrl: current.toString(), response: res };
      if (hop === maxRedirects) throw new Error("Too many webhook redirects");
      current = new URL(loc, current);
      continue;
    }
    return { finalUrl: current.toString(), response: res };
  }
  throw new Error("Redirect loop");
}
