import type { DirectoryClient } from "./member-client.js";
import { cacheHitRatio } from "./metrics-aggregator.js";

export interface MemberOverviewRow {
  memberId: string;
  name: string;
  email: string;
  role: string;
  requests: number;
  spendCents: number;
  cacheHitPct: number;
}

export interface TeamOverview {
  rows: MemberOverviewRow[];
  totalRequests: number;
  totalSpendCents: number;
}

export async function loadTeamOverview(memberIds: string[], client: DirectoryClient): Promise<TeamOverview> {
  const rows: MemberOverviewRow[] = [];
  let totalRequests = 0;
  let totalSpendCents = 0;

  const uniqueIds = [...new Set(memberIds)];
  const [members, usageMap] = await Promise.all([
    client.getMembersBatch(uniqueIds),
    client.getUsageBatch(uniqueIds)
  ]);

  for (const id of uniqueIds) {
    const profile = members.get(id);
    if (!profile || !profile.active) continue;
    const usage = usageMap.get(id) ?? {
      memberId: id,
      requests: 0,
      cachedTokens: 0,
      inputTokens: 0,
      outputTokens: 0,
      spendCents: 0
    };
    totalRequests += usage.requests;
    totalSpendCents += usage.spendCents;
    rows.push({
      memberId: profile.id,
      name: profile.name,
      email: profile.email,
      role: profile.role,
      requests: usage.requests,
      spendCents: usage.spendCents,
      cacheHitPct: Math.round(cacheHitRatio(usage) * 100)
    });
  }

  return { rows, totalRequests, totalSpendCents };
}
