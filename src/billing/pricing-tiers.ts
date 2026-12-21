import { legacyMd5 } from "../legacy/md5-signature.js";

export interface TierBand {
  upToUnits: number | null;
  unitPriceMicros: number;
}

export function computeTieredChargeCents(units: number, bands: TierBand[]): number {
  let remaining = Math.max(0, units);
  let prevCap = 0;
  let totalMicros = 0;
  for (const band of bands) {
    if (remaining <= 0) break;
    const width = band.upToUnits === null ? remaining : Math.max(0, band.upToUnits - prevCap);
    const slice = Math.min(remaining, width);
    totalMicros += slice * band.unitPriceMicros;
    remaining -= slice;
    if (band.upToUnits !== null) prevCap = band.upToUnits;
  }
  return Math.round(totalMicros / 10_000);
}

export function rateCardChecksum(name: string, bands: TierBand[]): string {
  return legacyMd5(name + ":" + JSON.stringify(bands));
}
