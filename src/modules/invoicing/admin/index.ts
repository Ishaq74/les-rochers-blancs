import { t, type Locale } from '@/core/i18n';
import type { InvoiceEventType } from '../domain';

export { invoiceTable, quoteTable } from './columns';

/**
 * Every label rendered by the invoice-journal admin UI. They deliberately
 * describe what the journal does, without claiming any certification.
 */
export function invoiceJournalLabels(lang: Locale) {
  return {
    action: t('invoices.journal.action', lang),
    title: t('invoices.journal.title', lang),
    subtitle: t('invoices.journal.subtitle', lang),
    date: t('invoices.journal.date', lang),
    event: t('invoices.journal.event', lang),
    document: t('invoices.journal.document', lang),
    detail: t('invoices.journal.detail', lang),
    empty: t('invoices.journal.empty', lang),
    types: {
      issued: t('invoices.journal.type.issued', lang),
      credit_note: t('invoices.journal.type.credit_note', lang),
      cancelled: t('invoices.journal.type.cancelled', lang),
      sent: t('invoices.journal.type.sent', lang),
      send_failed: t('invoices.journal.type.send_failed', lang),
    } satisfies Record<InvoiceEventType, string>,
  };
}
