import { legacyMd5 } from "../legacy/md5-signature.js";
import type { MemberUsageSummary } from "../shared/types.js";

export function cacheHitRatio(summary: Pick<MemberUsageSummary, "cachedTokens" | "inputTokens">): number {
  if (summary.inputTokens <= 0) return 0;
  return Math.min(1, summary.cachedTokens / summary.inputTokens);
}

export function snapshotEtag(workspaceId: string, totalSpendCents: number, totalRequests: number): string {
  return legacyMd5(`${workspaceId}:${totalSpendCents}:${totalRequests}`);
}
