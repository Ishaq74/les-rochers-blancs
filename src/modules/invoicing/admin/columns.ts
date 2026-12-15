import type { AdminTableDescriptor } from '@/core/admin-table';
import { t, type Locale } from '@/core/i18n';
import type { createInvoicingLoaders, invoicingLoaders } from '@/modules/invoicing/loaders';
import { isInvoiceArchived, isInvoiceIssued } from '@/modules/invoicing/domain';
import { INVOICE_STATUSES, QUOTE_STATUSES } from '@/modules/invoicing/schema';

type Invoice = Awaited<ReturnType<typeof invoicingLoaders.listAdminInvoices>>['items'][number];
type Quote = Awaited<ReturnType<typeof invoicingLoaders.listAdminQuotes>>['items'][number];

/** The lifecycle shown to an operator; cancelled and archived are derived, never stored on the invoice. */
export type InvoiceState = 'draft' | 'issued' | 'cancelled' | 'archived';

export const INVOICE_STATE_LABELS: Readonly<Record<InvoiceState, string>> = {
  draft: 'Brouillon',
  issued: 'Émise',
  cancelled: 'Annulée',
  archived: 'Archivée',
};

/** Text badge used by the shared admin table, which renders cell values as text. */
export const INVOICE_STATE_BADGES: Readonly<Record<InvoiceState, string>> = {
  draft: '○ Brouillon',
  issued: '● Émise',
  cancelled: '● Annulée',
  archived: '▣ Archivée',
};

type StateLoaders = Pick<
  ReturnType<typeof createInvoicingLoaders>,
  'isInvoiceCancelled' | 'getInvoiceArchive'
>;

export type InvoiceAdminResult = Awaited<ReturnType<typeof invoicingLoaders.listAdminInvoices>> & {
  states?: Readonly<Record<string, InvoiceState>>;
};

/**
 * Reuses the module's read seams: cancellation comes from the correction note,
 * archival from the retention row, and everything else from the frozen status.
 */
export async function deriveInvoiceStates(
  loaders: StateLoaders,
  items: ReadonlyArray<Pick<Invoice, 'id' | 'status'>>,
): Promise<Record<string, InvoiceState>> {
  const entries = await Promise.all(items.map(async (invoice) => {
    if (!isInvoiceIssued(invoice.status)) return [invoice.id, 'draft' as const];
    const [cancelled, archive] = await Promise.all([
      loaders.isInvoiceCancelled(invoice.id),
      loaders.getInvoiceArchive(invoice.id),
    ]);
    const state: InvoiceState = cancelled
      ? 'cancelled'
      : archive && isInvoiceArchived(archive.archiveState) ? 'archived' : 'issued';
    return [invoice.id, state] as const;
  }));
  return Object.fromEntries(entries);
}

export function invoiceStateBadge(state: InvoiceState | undefined, status: string): string {
  const resolved = state ?? (isInvoiceIssued(status) ? 'issued' : 'draft');
  return INVOICE_STATE_BADGES[resolved];
}

const editAndDelete = (lang: Locale) => [
  { kind: 'edit', label: t('common.edit', lang) },
  { kind: 'delete', label: t('common.delete', lang) },
];

const statusOptions = (values: readonly string[], namespace: string, lang: Locale) => [
  { value: '', label: t('common.all', lang) },
  ...values.map((value) => ({ value, label: t(`${namespace}.${value}`, lang) })),
];

export const invoiceTable: AdminTableDescriptor<Invoice, InvoiceAdminResult> = {
  columns: ({ lang }) => [
    { key: 'number', label: t('invoices.table.number', lang) },
    { key: 'client', label: t('invoices.table.client', lang) },
    { key: 'status', label: t('invoices.table.status', lang) },
    { key: 'state', label: lang === 'fr' ? 'État' : 'State' },
    { key: 'date', label: t('invoices.table.date', lang) },
    { key: 'dueDate', label: t('invoices.table.dueDate', lang) },
    { key: 'total', label: t('invoices.table.total', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'status',
    label: t('invoices.table.status', lang),
    options: statusOptions(INVOICE_STATUSES, 'invoices.status', lang),
  }],
  rowActions: ({ lang }) => [
    ...editAndDelete(lang),
    { kind: 'issue', label: lang === 'fr' ? 'Émettre' : 'Issue' },
    { kind: 'credit-note', label: lang === 'fr' ? 'Avoir' : 'Credit note' },
    { kind: 'cancel', label: lang === 'fr' ? 'Annuler' : 'Cancel' },
    { kind: 'archive', label: lang === 'fr' ? 'Archiver (expirées)' : 'Archive (expired)' },
    { kind: 'journal', label: t('invoices.journal.action', lang) },
    { kind: 'emit', label: t('invoices.document.emit', lang) },
    { kind: 'preview', label: t('invoices.document.preview', lang) },
    { kind: 'download', label: t('invoices.document.download', lang) },
    { kind: 'send', label: t('invoices.document.send', lang) },
  ],
  formatRow: (row, { lang, result }) => ({
    id: row.id,
    number: row.invoiceNumber,
    client: row.clientId || '—',
    status: t(`invoices.status.${row.status}`, lang),
    state: invoiceStateBadge(result?.states?.[row.id], row.status),
    date: row.issueDate || '',
    dueDate: row.dueDate || '',
    total: `${row.total || '0'} €`,
  }),
};

export const quoteTable: AdminTableDescriptor<Quote> = {
  columns: ({ lang }) => [
    { key: 'number', label: t('quotes.table.number', lang) },
    { key: 'client', label: t('quotes.table.client', lang) },
    { key: 'status', label: t('quotes.table.status', lang) },
    { key: 'date', label: t('quotes.table.date', lang) },
    { key: 'validity', label: t('quotes.table.validity', lang) },
    { key: 'total', label: t('quotes.table.total', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'status',
    label: t('quotes.table.status', lang),
    options: statusOptions(QUOTE_STATUSES, 'quotes.status', lang),
  }],
  rowActions: ({ lang }) => [
    { kind: 'edit', label: t('common.edit', lang) },
    { kind: 'convert', label: t('quotes.convert.toInvoice', lang) },
    { kind: 'delete', label: t('common.delete', lang) },
  ],
  formatRow: (row, { lang }) => ({
    id: row.id,
    number: row.quoteNumber,
    client: row.clientId || '—',
    status: t(`quotes.status.${row.status}`, lang),
    date: row.issueDate || '',
    validity: row.validUntil || '',
    total: `${row.total || '0'} €`,
  }),
};
