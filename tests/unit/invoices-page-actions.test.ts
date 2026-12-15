import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES, t } from '@/core/i18n';
import { invoiceTable } from '@/modules/invoicing/admin';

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

  it('wires the row actions in the invoicing module, with the page as an adapter', () => {
    const page = read('src/pages/admin/invoices.astro');
    const dispatcher = read('src/modules/invoicing/components/admin/document-actions.ts');
    const component = read('src/modules/invoicing/components/admin/InvoiceDocumentActions.astro');

    expect(page).toContain('InvoiceDocumentActions');
    expect(dispatcher).toContain('emitInvoiceDocument');
    expect(dispatcher).toContain('/admin/invoices/preview?id=');
    expect(dispatcher).toContain('/api/admin/invoices/');
    expect(dispatcher).toContain('sendInvoiceByEmail');
    expect(component).toContain('aria-live="polite"');
  });

  it('renders the printable preview from the module component on an admin page', () => {
    const page = read('src/pages/admin/invoices/preview.astro');
    const preview = read('src/modules/invoicing/components/admin/InvoicePreview.astro');
    const component = read('src/modules/invoicing/components/admin/InvoicePrint.astro');

    expect(resolve(process.cwd(), 'src/pages/admin/invoices/preview.astro').replaceAll('\\', '/'))
      .toContain('/src/pages/admin/');
    expect(page).toContain('InvoicePreview');
    expect(preview).toContain('getPrintPreview');
    expect(preview).toContain('InvoicePrint');
    expect(component).toContain('preview.lines');
    expect(component).toContain('@media print');
    expect(component).toContain('invoices.document.print');
  });
});
