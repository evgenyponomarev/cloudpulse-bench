import { describe, expect, it } from "vitest";
import { IdempotencyConflictError, InvoiceStore, migrateV1ToV2, type InvoiceV1 } from "../src/billing/invoice-store.js";

describe("Task 3: Invoice store idempotency & schema v2 migration", () => {
  it("deduplicates identical replays and rejects conflicting replays", () => {
    const store = new InvoiceStore();
    store.applyEvent({ idempotencyKey: "ev_1", invoiceId: "inv_1", kind: "charge", amountCents: 1500, metadata: { a: "1" } });
    // Replay with updated metadata but same kind & amountCents should NOT double charge
    const again = store.applyEvent({ idempotencyKey: "ev_1", invoiceId: "inv_1", kind: "charge", amountCents: 1500, metadata: { a: "2" } });
    expect(again.subtotalCents).toBe(1500);
    expect(again.events).toHaveLength(1);

    // Conflicting amount or kind throws IdempotencyConflictError
    expect(() =>
      store.applyEvent({ idempotencyKey: "ev_1", invoiceId: "inv_1", kind: "charge", amountCents: 2000 })
    ).toThrow(IdempotencyConflictError);
    expect(() =>
      store.applyEvent({ idempotencyKey: "ev_1", invoiceId: "inv_1", kind: "refund", amountCents: 1500 })
    ).toThrow(IdempotencyConflictError);
  });

  it("migrates v1 invoices calculating refundedCents and netCents accurately", () => {
    const v1: InvoiceV1 = {
      schemaVersion: 1,
      invoiceId: "inv_legacy",
      subtotalCents: 5000,
      events: [
        { idempotencyKey: "k1", invoiceId: "inv_legacy", kind: "charge", amountCents: 3000 },
        { idempotencyKey: "k2", invoiceId: "inv_legacy", kind: "charge", amountCents: 2000 },
        { idempotencyKey: "k3", invoiceId: "inv_legacy", kind: "refund", amountCents: 1250 }
      ]
    };
    const v2 = migrateV1ToV2(v1);
    expect(v2.schemaVersion).toBe(2);
    expect(v2.subtotalCents).toBe(5000);
    expect(v2.refundedCents).toBe(1250);
    expect(v2.netCents).toBe(3750);
  });
});
