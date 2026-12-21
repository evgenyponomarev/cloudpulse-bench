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
  private appliedEvents = new Map<string, { event: InvoiceEvent; invoice: InvoiceV2 }>();

  applyEvent(event: InvoiceEvent): InvoiceV2 {
    const applied = this.appliedEvents.get(event.idempotencyKey);
    if (applied) {
      if (applied.event.invoiceId !== event.invoiceId || applied.event.kind !== event.kind ||
          applied.event.amountCents !== event.amountCents) {
        throw new IdempotencyConflictError(event.idempotencyKey);
      }
      return applied.invoice;
    }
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
    const storedEvent = { ...event };
    inv.events.push(storedEvent);
    if (event.kind === "charge") {
      inv.subtotalCents += event.amountCents;
    } else {
      inv.refundedCents += event.amountCents;
    }
    inv.netCents = inv.subtotalCents - inv.refundedCents;
    this.appliedEvents.set(event.idempotencyKey, { event: { ...storedEvent }, invoice: inv });
    return inv;
  }

  getInvoice(invoiceId: string): InvoiceV2 | undefined {
    return this.invoices.get(invoiceId);
  }
}

export function migrateV1ToV2(v1: InvoiceV1): InvoiceV2 {
  const refundedCents = v1.events.reduce((sum, event) => sum + (event.kind === "refund" ? event.amountCents : 0), 0);
  return {
    schemaVersion: 2,
    invoiceId: v1.invoiceId,
    subtotalCents: v1.subtotalCents,
    refundedCents,
    netCents: v1.subtotalCents - refundedCents,
    events: [...v1.events]
  };
}
