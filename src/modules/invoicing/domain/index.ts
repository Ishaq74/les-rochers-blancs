/**
 * Pure rules of the invoicing domain. No database, no I/O: the immutable
 * snapshot and the numbering contract are decided here and reused by every
 * emission path (direct issuance and quote conversion).
 */

export type InvoiceLineSnapshot = {
  description: string;
  quantity: string;
  unitPrice: string;
  taxRate: string;
  total: string;
  sortOrder: number;
};

export type CustomerIdentity = {
  id: string | null;
  firstName: string;
  lastName: string;
  company: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  postalCode: string | null;
  country: string | null;
};

export type TaxBreakdownEntry = {
  taxRate: string;
  taxableAmount: string;
  taxAmount: string;
};

export type InvoiceSnapshotData = {
  number: string;
  series: string;
  year: number;
  sequence: number;
  issueDate: string;
  dueDate: string;
  issuedAt: string;
  customer: CustomerIdentity | null;
  lines: InvoiceLineSnapshot[];
  taxBreakdown: TaxBreakdownEntry[];
  subtotal: string;
  taxAmount: string;
  total: string;
  notes: string | null;
  sourceQuoteId: string | null;
};

function money(value: string | number | null | undefined): string {
  return (Math.round(Number(value ?? 0) * 100) / 100).toFixed(2);
}

/** A issued (non-draft) invoice is frozen: no update, no deletion. */
export function isInvoiceIssued(status: string): boolean {
  return status !== 'draft';
}

// =====================================================
// RETENTION AND INTERMEDIATE ARCHIVE
// =====================================================

/** Legal retention of accounting supporting documents, from year-end (S6, S9). */
export const INVOICE_RETENTION_YEARS = 10;

export const INVOICE_ARCHIVE_STATES = ['active', 'intermediate_archive'] as const;
export type InvoiceArchiveState = (typeof INVOICE_ARCHIVE_STATES)[number];

/**
 * Ten years after the close of the financial year of issue — not ten years
 * after the invoice date, and never a deadline that deletes the document.
 */
export function invoiceRetentionUntil(issueDate: string | Date): string {
  const date = issueDate instanceof Date ? issueDate : new Date(issueDate);
  return `${date.getUTCFullYear() + INVOICE_RETENTION_YEARS}-12-31`;
}

/** Only the separate, restricted intermediate archive counts as archived. */
export function isInvoiceArchived(state: string): boolean {
  return state === 'intermediate_archive';
}

/** A quote becomes read-only from the moment it is converted. */
export function isQuoteLocked(quote: { status: string; convertedInvoiceId?: string | null }): boolean {
  return quote.status === 'converted' || Boolean(quote.convertedInvoiceId);
}

/** Numbering is per series and per year, allocated in ascending order. */
export function formatInvoiceNumber(series: string, year: number, sequence: number): string {
  return `${series}-${year}-${String(sequence).padStart(3, '0')}`;
}

/** One entry per VAT rate, with the taxable amount and the tax amount. */
export function buildTaxBreakdown(
  lines: ReadonlyArray<{ total: string; taxRate?: string | null }>,
): TaxBreakdownEntry[] {
  const byRate = new Map<string, number>();
  for (const line of lines) {
    const rate = line.taxRate ?? '0';
    byRate.set(rate, (byRate.get(rate) ?? 0) + Number(line.total ?? 0));
  }
  return [...byRate.entries()]
    .sort(([left], [right]) => Number(left) - Number(right))
    .map(([taxRate, taxable]) => ({
      taxRate,
      taxableAmount: money(taxable),
      taxAmount: money(Number(taxable) * Number(taxRate) / 100),
    }));
}

/**
 * Copies every mutable source value into a brand-new plain object so a later
 * change to a Customer or to draft lines cannot rewrite the issued document.
 */
export function buildInvoiceSnapshot(input: {
  number: string;
  series: string;
  year: number;
  sequence: number;
  issueDate: string;
  dueDate: string;
  issuedAt: string;
  customer: CustomerIdentity | null;
  lines: ReadonlyArray<{
    description: string;
    quantity: string;
    unitPrice: string;
    taxRate?: string | null;
    total: string;
    sortOrder?: number | null;
  }>;
  subtotal: string;
  taxAmount: string;
  total: string;
  notes?: string | null;
  sourceQuoteId?: string | null;
}): InvoiceSnapshotData {
  const lines: InvoiceLineSnapshot[] = input.lines.map((line, index) => ({
    description: line.description,
    quantity: String(line.quantity),
    unitPrice: String(line.unitPrice),
    taxRate: String(line.taxRate ?? '0'),
    total: String(line.total),
    sortOrder: line.sortOrder ?? index,
  }));
  const breakdown = buildTaxBreakdown(lines);

  return {
    number: input.number,
    series: input.series,
    year: input.year,
    sequence: input.sequence,
    issueDate: input.issueDate,
    dueDate: input.dueDate,
    issuedAt: input.issuedAt,
    customer: input.customer ? { ...input.customer } : null,
    lines,
    taxBreakdown: breakdown,
    subtotal: money(input.subtotal),
    taxAmount: money(input.taxAmount),
    total: money(input.total),
    notes: input.notes ?? null,
    sourceQuoteId: input.sourceQuoteId ?? null,
  };
}

// =====================================================
// CORRECTIONS — CREDIT NOTE AND CANCELLATION
// =====================================================

export type CreditNoteKind = 'credit' | 'cancellation';

export type OriginalInvoiceReference = {
  id: string;
  number: string;
  issueDate: string;
};

export type CreditNoteSnapshotData = {
  number: string;
  series: string;
  year: number;
  sequence: number;
  kind: CreditNoteKind;
  issuedAt: string;
  reason: string | null;
  total: string;
  originalInvoice: OriginalInvoiceReference & {
    document: InvoiceSnapshotData | null;
  };
};

function copyDocument(document: InvoiceSnapshotData | null): InvoiceSnapshotData | null {
  if (!document) return null;
  return {
    ...document,
    customer: document.customer ? { ...document.customer } : null,
    lines: document.lines.map((line) => ({ ...line })),
    taxBreakdown: document.taxBreakdown.map((entry) => ({ ...entry })),
  };
}

/**
 * The frozen snapshot is the authoritative source for the original number and
 * date; the mutable invoice row is only a fallback for a legacy document that
 * predates snapshots. A correction never takes these values from user input.
 */
export function originalInvoiceReference(
  invoice: { id: string; invoiceNumber: string; issueDate: string },
  snapshot: Pick<InvoiceSnapshotData, 'number' | 'issueDate'> | null,
): OriginalInvoiceReference {
  return {
    id: invoice.id,
    number: snapshot?.number ?? invoice.invoiceNumber,
    issueDate: String(snapshot?.issueDate ?? invoice.issueDate).slice(0, 10),
  };
}

/**
 * A credit note or a cancellation is a new document with its own number. It
 * carries an exact, frozen reference to the invoice it corrects and a copy of
 * that invoice's document, so the correction remains auditable on its own.
 */
export function buildCreditNoteSnapshot(input: {
  number: string;
  series: string;
  year: number;
  sequence: number;
  kind: CreditNoteKind;
  issuedAt: string;
  reason?: string | null;
  total: string;
  original: OriginalInvoiceReference & { document: InvoiceSnapshotData | null };
}): CreditNoteSnapshotData {
  return {
    number: input.number,
    series: input.series,
    year: input.year,
    sequence: input.sequence,
    kind: input.kind,
    issuedAt: input.issuedAt,
    reason: input.reason ?? null,
    total: money(input.total),
    originalInvoice: {
      id: input.original.id,
      number: input.original.number,
      issueDate: input.original.issueDate,
      document: copyDocument(input.original.document),
    },
  };
}

// =====================================================
// LIFECYCLE JOURNAL — DOMAIN VOCABULARY
// =====================================================

/** The four lifecycle events. This is the only set of events that may be journalised. */
export const INVOICE_EVENT_TYPES = ['issued', 'credit_note', 'cancelled', 'sent'] as const;

export type InvoiceEventType = (typeof INVOICE_EVENT_TYPES)[number];

export type InvoiceEventInput = {
  invoiceId: string;
  eventType: InvoiceEventType;
  occurredAt: string;
  documentNumber: string;
  detail?: string | null;
};

/** The read model: timestamps come back as `Date` from the database, as ISO strings from in-memory seams. */
export type InvoiceEvent = {
  id: string;
  invoiceId: string;
  eventType: InvoiceEventType;
  occurredAt: Date | string;
  documentNumber: string;
  detail: string | null;
};

export function isInvoiceEventType(value: string): value is InvoiceEventType {
  return (INVOICE_EVENT_TYPES as readonly string[]).includes(value);
}

/** Events are plain, frozen records: the journal is only ever appended to. */
export function buildInvoiceEvent(input: InvoiceEventInput): InvoiceEventInput {
  return {
    invoiceId: input.invoiceId,
    eventType: input.eventType,
    occurredAt: input.occurredAt,
    documentNumber: input.documentNumber,
    detail: input.detail ?? null,
  };
}
