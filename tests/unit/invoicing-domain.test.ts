import { describe, expect, it } from 'vitest';
import {
  buildCreditNoteSnapshot,
  buildInvoiceEvent,
  buildInvoiceSnapshot,
  buildTaxBreakdown,
  formatInvoiceNumber,
  isInvoiceEventType,
  isInvoiceIssued,
  isQuoteLocked,
  originalInvoiceReference,
  INVOICE_EVENT_TYPES,
  type InvoiceSnapshotData,
} from '@/modules/invoicing/domain';

describe('invoicing domain', () => {
  it('formats a continuous per-year invoice number', () => {
    expect(formatInvoiceNumber('F', 2026, 1)).toBe('F-2026-001');
    expect(formatInvoiceNumber('F', 2026, 42)).toBe('F-2026-042');
    expect(formatInvoiceNumber('F', 2026, 1234)).toBe('F-2026-1234');
  });

  it('treats every non-draft invoice as issued', () => {
    expect(isInvoiceIssued('draft')).toBe(false);
    expect(isInvoiceIssued('sent')).toBe(true);
    expect(isInvoiceIssued('paid')).toBe(true);
    expect(isInvoiceIssued('overdue')).toBe(true);
    expect(isInvoiceIssued('cancelled')).toBe(true);
  });

  it('locks a quote once it has been converted', () => {
    expect(isQuoteLocked({ status: 'draft', convertedInvoiceId: null })).toBe(false);
    expect(isQuoteLocked({ status: 'sent', convertedInvoiceId: null })).toBe(false);
    expect(isQuoteLocked({ status: 'converted', convertedInvoiceId: 'invoice-1' })).toBe(true);
  });

  it('splits VAT by rate with an independent known-good total', () => {
    const breakdown = buildTaxBreakdown([
      { description: 'Room', quantity: '1', unitPrice: '100', total: '100', taxRate: '20' },
      { description: 'Coffee', quantity: '2', unitPrice: '25', total: '50', taxRate: '10' },
    ]);

    expect(breakdown).toEqual([
      { taxRate: '10', taxableAmount: '50.00', taxAmount: '5.00' },
      { taxRate: '20', taxableAmount: '100.00', taxAmount: '20.00' },
    ]);
    expect(breakdown.reduce((sum, entry) => sum + Number(entry.taxAmount), 0)).toBe(25);
  });

  it('freezes customer identity, line VAT rates and totals at emission', () => {
    const customer = {
      id: 'customer-1',
      firstName: 'Camille',
      lastName: 'Martin',
      company: 'Les Rochers',
      email: 'camille@example.test',
      phone: '0600000000',
      address: '12 rue du Phare',
      city: 'Biarritz',
      postalCode: '64200',
      country: 'France',
    };
    const lines = [
      { description: 'Nuitee', quantity: '2', unitPrice: '100', total: '200', taxRate: '10', sortOrder: 0 },
      { description: 'Petit-dejeuner', quantity: '2', unitPrice: '15', total: '30', taxRate: '10', sortOrder: 1 },
    ];

    const snapshot = buildInvoiceSnapshot({
      number: 'F-2026-001',
      series: 'F',
      year: 2026,
      sequence: 1,
      issueDate: '2026-01-05',
      dueDate: '2026-02-04',
      issuedAt: '2026-01-05T10:00:00.000Z',
      customer,
      lines,
      subtotal: '230',
      taxAmount: '23.00',
      total: '253.00',
      notes: 'Sejour',
      sourceQuoteId: null,
    });

    expect(snapshot).toEqual({
      number: 'F-2026-001',
      series: 'F',
      year: 2026,
      sequence: 1,
      issueDate: '2026-01-05',
      dueDate: '2026-02-04',
      issuedAt: '2026-01-05T10:00:00.000Z',
      customer: { ...customer },
      lines: [
        { description: 'Nuitee', quantity: '2', unitPrice: '100', taxRate: '10', total: '200', sortOrder: 0 },
        { description: 'Petit-dejeuner', quantity: '2', unitPrice: '15', taxRate: '10', total: '30', sortOrder: 1 },
      ],
      taxBreakdown: [{ taxRate: '10', taxableAmount: '230.00', taxAmount: '23.00' }],
      subtotal: '230.00',
      taxAmount: '23.00',
      total: '253.00',
      notes: 'Sejour',
      sourceQuoteId: null,
    });

    customer.firstName = 'Modifie';
    lines[0].description = 'Modifie';
    lines[0].taxRate = '20';

    expect(snapshot.customer?.firstName).toBe('Camille');
    expect(snapshot.lines[0].description).toBe('Nuitee');
    expect(snapshot.lines[0].taxRate).toBe('10');
  });

  it('references the original invoice by its frozen number and date', () => {
    const row = { id: 'invoice-1', invoiceNumber: 'DRAFT-1', issueDate: '2026-01-05' };

    expect(originalInvoiceReference(row, {
      number: 'F-2026-001', issueDate: '2026-01-05',
    } as InvoiceSnapshotData)).toEqual({
      id: 'invoice-1', number: 'F-2026-001', issueDate: '2026-01-05',
    });
    expect(originalInvoiceReference(row, null)).toEqual({
      id: 'invoice-1', number: 'DRAFT-1', issueDate: '2026-01-05',
    });
  });

  it('freezes a credit note snapshot with its own number and the original document', () => {
    const document = buildInvoiceSnapshot({
      number: 'F-2026-001',
      series: 'F',
      year: 2026,
      sequence: 1,
      issueDate: '2026-01-05',
      dueDate: '2026-02-04',
      issuedAt: '2026-01-05T10:00:00.000Z',
      customer: null,
      lines: [{ description: 'Nuitee', quantity: '2', unitPrice: '100', taxRate: '10', total: '200', sortOrder: 0 }],
      subtotal: '200',
      taxAmount: '20',
      total: '220',
      sourceQuoteId: null,
    });

    const snapshot = buildCreditNoteSnapshot({
      number: 'F-2026-011',
      series: 'F',
      year: 2026,
      sequence: 11,
      kind: 'credit',
      issuedAt: '2026-02-01T10:00:00.000Z',
      reason: 'Erreur de prix',
      total: '220.00',
      original: { id: 'invoice-1', number: 'F-2026-001', issueDate: '2026-01-05', document },
    });

    expect(snapshot).toMatchObject({
      number: 'F-2026-011',
      sequence: 11,
      kind: 'credit',
      reason: 'Erreur de prix',
      total: '220.00',
      originalInvoice: { id: 'invoice-1', number: 'F-2026-001', issueDate: '2026-01-05' },
    });
    expect(snapshot.originalInvoice.document?.number).toBe('F-2026-001');

    document.lines[0].description = 'Modifie';
    expect(snapshot.originalInvoice.document?.lines[0].description).toBe('Nuitee');
  });

  it('recognises exactly the lifecycle events of the immutable journal', () => {
    expect(INVOICE_EVENT_TYPES).toEqual(['issued', 'credit_note', 'cancelled', 'sent', 'send_failed']);
    for (const type of INVOICE_EVENT_TYPES) expect(isInvoiceEventType(type)).toBe(true);
    expect(isInvoiceEventType('paid')).toBe(false);
    expect(isInvoiceEventType('updated')).toBe(false);
  });

  it('builds a plain event record that cannot carry mutable source state', () => {
    const event = buildInvoiceEvent({
      invoiceId: 'invoice-1',
      eventType: 'sent',
      occurredAt: '2026-01-05T10:00:00.000Z',
      documentNumber: 'F-2026-001',
    });

    expect(event).toEqual({
      invoiceId: 'invoice-1',
      eventType: 'sent',
      occurredAt: '2026-01-05T10:00:00.000Z',
      documentNumber: 'F-2026-001',
      detail: null,
    });
  });
});
