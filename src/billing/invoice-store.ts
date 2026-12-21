export class IdempotencyConflictError extends Error {
  constructor(key: string) {
    super(`Idempotency key conflict for ${key}`);
    this.name = "IdempotencyConflictError";
  }
}

export interface InvoiceEvent {
  idempotencyKey: string;
  invoiceId: string;
  kind: "charge" | "refund";
  amountCents: number;
  metadata?: Record<string, string>;
}

export interface InvoiceV1 {
  schemaVersion: 1;
  invoiceId: string;
  subtotalCents: number;
  events: InvoiceEvent[];
}

export interface InvoiceV2 {
  schemaVersion: 2;
  invoiceId: string;
  subtotalCents: number;
  refundedCents: number;
  netCents: number;
  events: InvoiceEvent[];
}

export class InvoiceStore {
  private invoices = new Map<string, InvoiceV2>();

  // BUG (Task 3): Does not deduplicate by idempotencyKey or throw IdempotencyConflictError on mismatched amountCents/kind!
  applyEvent(event: InvoiceEvent): InvoiceV2 {
    if (event.amountCents < 0) throw new Error("amountCents must be non-negative");
    let inv = this.invoices.get(event.invoiceId);
    if (!inv) {
      inv = {
        schemaVersion: 2,
        invoiceId: event.invoiceId,
        subtotalCents: 0,
        refundedCents: 0,
        netCents: 0,
        events: []
      };
      this.invoices.set(event.invoiceId, inv);
    }
    inv.events.push(event);
    if (event.kind === "charge") {
      inv.subtotalCents += event.amountCents;
    } else {
      inv.refundedCents += event.amountCents;
    }
    inv.netCents = inv.subtotalCents - inv.refundedCents;
    return inv;
  }

  getInvoice(invoiceId: string): InvoiceV2 | undefined {
    return this.invoices.get(invoiceId);
  }
}

// BUG (Task 3): Stub leaves refundedCents = 0 and netCents = subtotalCents instead of computing from v1 events!
export function migrateV1ToV2(v1: InvoiceV1): InvoiceV2 {
  return {
    schemaVersion: 2,
    invoiceId: v1.invoiceId,
    subtotalCents: v1.subtotalCents,
    refundedCents: 0,
    netCents: v1.subtotalCents,
    events: [...v1.events]
  };
}
