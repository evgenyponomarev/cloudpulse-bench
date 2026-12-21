export interface TaxRule {
  countryCode: string;
  rateBps: number;
  reverseChargeEligible: boolean;
}

export function calculateTaxCents(netCents: number, rule: TaxRule, hasVatId: boolean): number {
  if (netCents <= 0) return 0;
  if (rule.reverseChargeEligible && hasVatId) return 0;
  return Math.round((netCents * rule.rateBps) / 10_000);
}
