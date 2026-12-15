import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LOCALES } from '@/core/i18n';
import { invoiceJournalLabels } from '@/modules/invoicing/admin';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

describe('invoice journal admin labels', () => {
  it('labels every lifecycle event in every locale without claiming a certification', () => {
    for (const lang of LOCALES) {
      const labels = invoiceJournalLabels(lang);
      const rendered = [
        labels.title,
        labels.subtitle,
        labels.action,
        labels.date,
        labels.event,
        labels.document,
        labels.detail,
        labels.empty,
        ...Object.values(labels.types),
      ].join(' ');

      expect(Object.keys(labels.types).sort()).toEqual(['cancelled', 'credit_note', 'issued', 'send_failed', 'sent']);
      expect(rendered.trim()).not.toBe('');
      expect(rendered).not.toMatch(/NF\s*-?\s*(525|203)/i);
    }
  });

  it('renders the journal from the module component and keeps the page an adapter', () => {
    const component = read('src/modules/invoicing/components/admin/InvoiceJournal.astro');
    const page = read('src/pages/admin/invoices.astro');

    expect(component).toContain('invoiceJournalLabels');
    expect(component).toContain('labels.types[event.eventType]');
    expect(page).toContain('InvoiceJournal');
    expect(page).toContain('getInvoiceEvents');
    expect(`${component}\n${page}`).not.toMatch(/NF\s*-?\s*(525|203)/i);
  });
});
