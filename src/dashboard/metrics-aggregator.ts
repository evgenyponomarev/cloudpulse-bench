import { sha256Hex } from "../shared/crypto.js";
import type { MemberUsageSummary } from "../shared/types.js";

export function cacheHitRatio(summary: Pick<MemberUsageSummary, "cachedTokens" | "inputTokens">): number {
  if (summary.inputTokens <= 0) return 0;
  return Math.min(1, summary.cachedTokens / summary.inputTokens);
}

export function snapshotEtag(workspaceId: string, totalSpendCents: number, totalRequests: number): string {
  return sha256Hex(`${workspaceId}:${totalSpendCents}:${totalRequests}`);
}
