import { addMoney, CurrencyMismatchError, parseCurrency, type MoneyAmount } from "../shared/money.js";
import { legacyMd5 } from "../legacy/md5-signature.js";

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
  return legacyMd5(`${p.id}:${p.accountId}:${p.amount.cents}:${p.amount.currency}`);
}

export { CurrencyMismatchError };
