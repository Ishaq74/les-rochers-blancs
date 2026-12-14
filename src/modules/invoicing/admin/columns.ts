import type { AdminTableDescriptor } from '@/core/admin-table';
import { t, type Locale } from '@/core/i18n';
import type { invoicingLoaders } from '@/modules/invoicing/loaders';
import { INVOICE_STATUSES, QUOTE_STATUSES } from '@/modules/invoicing/schema';

type Invoice = Awaited<ReturnType<typeof invoicingLoaders.listAdminInvoices>>['items'][number];
type Quote = Awaited<ReturnType<typeof invoicingLoaders.listAdminQuotes>>['items'][number];

const editAndDelete = (lang: Locale) => [
  { kind: 'edit', label: t('common.edit', lang) },
  { kind: 'delete', label: t('common.delete', lang) },
];

const statusOptions = (values: readonly string[], namespace: string, lang: Locale) => [
  { value: '', label: t('common.all', lang) },
  ...values.map((value) => ({ value, label: t(`${namespace}.${value}`, lang) })),
];

export const invoiceTable: AdminTableDescriptor<Invoice> = {
  columns: ({ lang }) => [
    { key: 'number', label: t('invoices.table.number', lang) },
    { key: 'client', label: t('invoices.table.client', lang) },
    { key: 'status', label: t('invoices.table.status', lang) },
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
    { kind: 'journal', label: t('invoices.journal.action', lang) },
    { kind: 'emit', label: t('invoices.document.emit', lang) },
    { kind: 'preview', label: t('invoices.document.preview', lang) },
    { kind: 'download', label: t('invoices.document.download', lang) },
    { kind: 'send', label: t('invoices.document.send', lang) },
  ],
  formatRow: (row, { lang }) => ({
    id: row.id,
    number: row.invoiceNumber,
    client: row.clientId || '—',
    status: t(`invoices.status.${row.status}`, lang),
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
