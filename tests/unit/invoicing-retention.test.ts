import { describe, expect, it } from 'vitest';

import {
  INVOICE_RETENTION_YEARS,
  invoiceRetentionUntil,
  isInvoiceArchived,
} from '@/modules/invoicing/domain';

describe('invoice retention and archive rules', () => {
  it('keeps an invoice for ten years after the close of its issue year', () => {
    expect(INVOICE_RETENTION_YEARS).toBe(10);
    expect(invoiceRetentionUntil('2026-01-05')).toBe('2036-12-31');
    expect(invoiceRetentionUntil('2026-12-31')).toBe('2036-12-31');
    expect(invoiceRetentionUntil(new Date('2025-06-01T00:00:00Z'))).toBe('2035-12-31');
  });

  it('distinguishes the active area from the restricted intermediate archive', () => {
    expect(isInvoiceArchived('active')).toBe(false);
    expect(isInvoiceArchived('intermediate_archive')).toBe(true);
  });
});
