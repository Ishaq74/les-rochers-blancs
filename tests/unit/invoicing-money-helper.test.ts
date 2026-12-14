import { describe, expect, it } from 'vitest';
import { money } from '@/modules/invoicing/domain';
import { buildReadableRepresentation } from '@/modules/invoicing/emission';
import type { InvoiceSnapshotData } from '@/modules/invoicing/domain';
import type { EmissionIssuer } from '@/modules/invoicing/emission';

describe('invoicing money helper', () => {
  it('formats every amount with one shared, half-up-to-two-decimals rule', () => {
    expect(money('10')).toBe('10.00');
    expect(money(10.005)).toBe('10.01');
    expect(money('0.004')).toBe('0.00');
    expect(money(null)).toBe('0.00');
    expect(money(undefined)).toBe('0.00');
  });

  it('is the helper used by the readable representation', () => {
    const snapshot: InvoiceSnapshotData = {
      number: 'F-2026-001', series: 'F', year: 2026, sequence: 1,
      issueDate: '2026-01-05', dueDate: '2026-02-04', issuedAt: '2026-01-05T10:00:00.000Z',
      customer: null,
      lines: [{ description: 'Nuitée', quantity: '2', unitPrice: '100.005', taxRate: '10', total: '200.01', sortOrder: 0 }],
      taxBreakdown: [{ taxRate: '10', taxableAmount: '200.01', taxAmount: '20' }],
      subtotal: '200.01', taxAmount: '20', total: '220.01', notes: null, sourceQuoteId: null,
    };
    const issuer: EmissionIssuer = {
      name: 'Les Rochers Blancs', addressLine: 'Semnoz', city: 'Annecy', postalCode: '74000',
      countryCode: 'FR', vatId: null, registrationId: null, email: null,
    };
    const lines = buildReadableRepresentation(snapshot, issuer).lines.map((line) => line.text).join('\n');
    expect(lines).toContain(money('100.005'));
    expect(lines).toContain(money('200.01'));
    expect(lines).toContain('Total TTC : 220.01');
  });
});
