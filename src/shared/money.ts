import type { IsoCurrency } from "./types.js";

export class CurrencyMismatchError extends Error {
  constructor(left: string, right: string) {
    super(`Cannot combine different currencies: ${left} vs ${right}`);
    this.name = "CurrencyMismatchError";
  }
}

export interface MoneyAmount {
  cents: number;
  currency: IsoCurrency;
}

const SYMBOLS: Record<string, IsoCurrency> = {
  $: "USD",
  "€": "EUR",
  "£": "GBP"
};

export function parseCurrency(raw: string, fallbackCurrency: IsoCurrency = "USD"): MoneyAmount {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error("Empty money value");
  const sym = SYMBOLS[trimmed[0]];
  if (sym) {
    const num = Number(trimmed.slice(1).trim());
    if (!Number.isFinite(num)) throw new Error(`Invalid money number: ${raw}`);
    return { cents: Math.round(num * 100), currency: sym };
  }
  const parts = trimmed.split(/\s+/);
  const num = Number(parts[0]);
  if (!Number.isFinite(num)) throw new Error(`Invalid money number: ${raw}`);
  const cur = (parts[1] ? parts[1].toUpperCase() : fallbackCurrency) as IsoCurrency;
  if (cur !== "USD" && cur !== "EUR" && cur !== "GBP") {
    throw new Error(`Unsupported currency: ${cur}`);
  }
  return { cents: Math.round(num * 100), currency: cur };
}

export const parseCurrencyValue = parseCurrency;

export function addMoney(a: MoneyAmount, b: MoneyAmount): MoneyAmount {
  if (a.currency !== b.currency) throw new CurrencyMismatchError(a.currency, b.currency);
  return { cents: a.cents + b.cents, currency: a.currency };
}

export function formatMoney(m: MoneyAmount): string {
  const sign = m.cents < 0 ? "-" : "";
  const abs = Math.abs(m.cents);
  return `${sign}${(abs / 100).toFixed(2)} ${m.currency}`;
}
