import { describe, expect, it } from "vitest";
import { addMoney, CurrencyMismatchError, formatMoney, parseCurrency, type MoneyAmount } from "../src/shared/money.js";
import { parsePostingLine, sumAccountPostings } from "../src/billing/ledger.js";

describe("Task 1: Money exports, rounding & currency mismatch guard", () => {
  it("parses floating-point strings accurately with Math.round instead of truncating", () => {
    // 19.99 * 100 in IEEE-754 is 1998.9999999999998 -> parseInt truncates to 1998!
    expect(parseCurrency("$19.99")).toEqual({ cents: 1999, currency: "USD" });
    expect(parseCurrency("19.99 EUR")).toEqual({ cents: 1999, currency: "EUR" });
    expect(parseCurrency("£0.29")).toEqual({ cents: 29, currency: "GBP" });
  });

  it("throws CurrencyMismatchError when adding mismatched currencies", () => {
    const usd: MoneyAmount = { cents: 500, currency: "USD" };
    const eur: MoneyAmount = { cents: 500, currency: "EUR" };
    expect(() => addMoney(usd, eur)).toThrow(CurrencyMismatchError);
  });

  it("sums ledger postings cleanly", () => {
    const lines = [
      parsePostingLine("p1", "acc_1", "$19.99", "vm"),
      parsePostingLine("p2", "acc_1", "0.01 USD", "tokens")
    ];
    const sum = sumAccountPostings(lines, "USD");
    expect(formatMoney(sum)).toBe("20.00 USD");
  });
});
