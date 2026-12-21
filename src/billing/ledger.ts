import { addMoney, CurrencyMismatchError, parseCurrency, type MoneyAmount } from "../shared/money.js";
import { sha256Hex } from "../shared/crypto.js";

export interface LedgerPosting {
  id: string;
  accountId: string;
  amount: MoneyAmount;
  memo: string;
}

export function sumAccountPostings(postings: LedgerPosting[], currency: MoneyAmount["currency"] = "USD"): MoneyAmount {
  let total: MoneyAmount = { cents: 0, currency };
  for (const p of postings) {
    total = addMoney(total, p.amount);
  }
  return total;
}

export function parsePostingLine(id: string, accountId: string, rawAmount: string, memo: string): LedgerPosting {
  return {
    id,
    accountId,
    amount: parseCurrency(rawAmount),
    memo
  };
}

export function postingDigest(p: LedgerPosting): string {
  return sha256Hex(`${p.id}:${p.accountId}:${p.amount.cents}:${p.amount.currency}`);
}

export { CurrencyMismatchError };
