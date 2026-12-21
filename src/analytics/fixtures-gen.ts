const ROUTES = ["/v1/chat/completions", "/v1/messages", "/v1/responses", "/v1/embeddings", "/v1/models"];

export function generateNdjsonLogs(count: number): string {
  const lines = new Array<string>(count);
  for (let i = 0; i < count; i++) {
    const route = ROUTES[i % ROUTES.length];
    const status = i % 29 === 0 ? 502 : i % 17 === 0 ? 429 : 200;
    const latencyMs = 15 + ((i * 37) % 480);
    lines[i] = `{"ts":${1700000000000 + i},"route":"${route}","status":${status},"latencyMs":${latencyMs}}`;
  }
  return lines.join("\n");
}
