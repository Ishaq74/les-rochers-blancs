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
