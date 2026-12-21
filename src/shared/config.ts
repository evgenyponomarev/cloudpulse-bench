import { legacyMd5 } from "../legacy/md5-signature.js";

export interface RuntimeConfig {
  environment: "development" | "staging" | "production";
  region: string;
  maxWebhookRedirects: number;
  defaultRateLimitPerMinute: number;
}

export function configFingerprint(cfg: RuntimeConfig): string {
  const canonical = `${cfg.environment}:${cfg.region}:${cfg.maxWebhookRedirects}:${cfg.defaultRateLimitPerMinute}`;
  return legacyMd5(canonical);
}
