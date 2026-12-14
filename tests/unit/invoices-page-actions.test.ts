import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES, t } from '@/core/i18n';
import { invoiceTable } from '@/modules/guest-records/admin';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');
const actionKinds = (lang: 'fr' | 'en' | 'ar' | 'zh') => {
  const part = invoiceTable.rowActions;
  if (typeof part !== 'function') throw new Error('invoiceTable has no row actions');
  return part({ lang, result: { items: [], total: 0, page: 1, totalPages: 0 } });
};

describe('invoice document actions visible to an administrator', () => {
  it('offers emit, preview, download and send row actions in every locale', () => {
    for (const lang of LOCALES) {
      const kinds = actionKinds(lang);
      expect(kinds.map((action) => action.kind)).toEqual(
        expect.arrayContaining(['emit', 'preview', 'download', 'send']),
      );
      for (const kind of ['emit', 'preview', 'download', 'send']) {
        expect(kinds.find((action) => action.kind === kind)?.label)
          .toBe(t(`invoices.document.${kind}`, lang));
      }
    }
  });

  it('wires the row actions to the module actions and the authorised routes', () => {
    const page = read('src/pages/admin/invoices.astro');

    expect(page).toContain("kind === 'emit'");
    expect(page).toContain('emitInvoiceDocument');
    expect(page).toContain("kind === 'preview'");
    expect(page).toContain('/admin/invoices/preview?id=');
    expect(page).toContain("kind === 'download'");
    expect(page).toContain('/api/admin/invoices/');
    expect(page).toContain("kind === 'send'");
    expect(page).toContain('sendInvoiceByEmail');
    expect(page).toContain('aria-live="polite"');
  });

  it('renders the printable preview from the module component on an admin page', () => {
    const page = read('src/pages/admin/invoices/preview.astro');
    const component = read('src/modules/invoicing/components/admin/InvoicePrint.astro');

    expect(resolve(process.cwd(), 'src/pages/admin/invoices/preview.astro').replaceAll('\\', '/'))
      .toContain('/src/pages/admin/');
    expect(page).toContain('getPrintPreview');
    expect(page).toContain('InvoicePrint');
    expect(component).toContain('preview.lines');
    expect(component).toContain('@media print');
    expect(component).toContain('invoices.document.print');
  });
});
