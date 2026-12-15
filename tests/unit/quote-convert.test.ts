import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { convertQuote, convertedQuotesHref } from '@/modules/invoicing/components/admin/quote-convert';

describe('quote conversion admin seam', () => {
  it('sends only the inputs the action reads and returns the generated number', async () => {
    const api = vi.fn(async () => ({ data: { invoiceId: 'i1', invoiceNumber: 'F-2026-001' } }));
    const result = await convertQuote({ quoteId: 'q1', dueDate: '2026-05-01' }, api);
    expect(api).toHaveBeenCalledWith('convertQuoteToInvoice', {
      quoteId: 'q1', dueDate: '2026-05-01',
    });
    expect(result).toEqual({ invoiceNumber: 'F-2026-001' });
  });

  it('does not invent an invoice number when no due date is supplied', async () => {
    const api = vi.fn(async () => ({ invoiceNumber: 'F-2026-002' }));
    await expect(convertQuote({ quoteId: 'q1' }, api)).resolves.toEqual({ invoiceNumber: 'F-2026-002' });
    expect(api).toHaveBeenCalledWith('convertQuoteToInvoice', { quoteId: 'q1' });
  });

  it('surfaces a rejected conversion instead of a fake number', async () => {
    const api = vi.fn(async () => ({ type: 'AstroActionError', error: { code: 'CONFLICT' } }));
    await expect(convertQuote({ quoteId: 'q1' }, api)).rejects.toThrow('conversion failed');
  });

  it('links the generated number back to the invoices list', () => {
    expect(convertedQuotesHref('F-2026-001')).toBe('/admin/quotes?converted=F-2026-001');
  });

  it('removes the misleading invoice-number field from the live admin dialog', () => {
    const root = process.cwd();
    const page = fs.readFileSync(path.join(root, 'src/pages/admin/quotes.astro'), 'utf8');
    const dialog = fs.readFileSync(
      path.join(root, 'src/modules/invoicing/components/admin/QuoteConvertActions.astro'), 'utf8',
    );
    expect(page).toContain('QuoteConvertActions');
    expect(page).not.toContain('name="invoiceNumber"');
    expect(page).not.toContain("kind === 'convert'");
    expect(dialog).not.toContain('name="invoiceNumber"');
    expect(dialog).toContain('data-converted-invoice');
    expect(dialog).toContain('name="dueDate"');
  });
});
