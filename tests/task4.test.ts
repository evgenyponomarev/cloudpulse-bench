import { describe, expect, it } from "vitest";
import { loadTeamOverview } from "../src/dashboard/overview-loader.js";
import type { DirectoryClient } from "../src/dashboard/member-client.js";
import type { MemberProfile, MemberUsageSummary } from "../src/shared/types.js";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("Task 4: Parallel batched dashboard overview loader", () => {
  it("fetches members and usage concurrently in batches, deduplicates IDs, and finishes < 120ms", async () => {
    let singleCalls = 0;
    let batchCalls = 0;
    const ids = Array.from({ length: 25 }, (_, i) => `mem_${i + 1}`);
    const withDuplicates = [...ids, "mem_1", "mem_5", "mem_10"];

    const client: DirectoryClient = {
      async getMember() {
        singleCalls += 1;
        await sleep(35);
        return null;
      },
      async getMembersBatch(reqIds) {
        batchCalls += 1;
        await sleep(35);
        const map = new Map<string, MemberProfile>();
        for (const id of reqIds) {
          map.set(id, { id, email: `${id}@fluence.test`, name: `Name ${id}`, role: "member", active: id !== "mem_25" });
        }
        return map;
      },
      async getUsageBatch(reqIds) {
        await sleep(35);
        const map = new Map<string, MemberUsageSummary>();
        for (const id of reqIds) {
          map.set(id, { memberId: id, requests: 10, cachedTokens: 800, inputTokens: 1000, outputTokens: 100, spendCents: 25 });
        }
        return map;
      }
    };

    const t0 = performance.now();
    const overview = await loadTeamOverview(withDuplicates, client);
    const elapsed = performance.now() - t0;

    expect(singleCalls).toBe(0);
    expect(batchCalls).toBe(1);
    expect(elapsed).toBeLessThan(120);
    expect(overview.rows).toHaveLength(24); // mem_25 inactive, duplicates removed
    expect(overview.rows[0].memberId).toBe("mem_1");
    expect(overview.totalRequests).toBe(240);
    expect(overview.totalSpendCents).toBe(600);
  });
});
