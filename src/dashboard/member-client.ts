import type { MemberProfile, MemberUsageSummary } from "../shared/types.js";

export interface DirectoryClient {
  getMember(id: string): Promise<MemberProfile | null>;
  getMembersBatch(ids: string[]): Promise<Map<string, MemberProfile>>;
  getUsageBatch(ids: string[]): Promise<Map<string, MemberUsageSummary>>;
}
