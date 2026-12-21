export type IsoCurrency = "USD" | "EUR" | "GBP";

export interface AuditEnvelope<T> {
  id: string;
  createdAtMs: number;
  checksum: string;
  payload: T;
}

export interface MemberProfile {
  id: string;
  email: string;
  name: string;
  role: "owner" | "admin" | "member" | "billing";
  active: boolean;
}

export interface MemberUsageSummary {
  memberId: string;
  requests: number;
  cachedTokens: number;
  inputTokens: number;
  outputTokens: number;
  spendCents: number;
}
