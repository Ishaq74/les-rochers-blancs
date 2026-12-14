import type { AdminTableDescriptor } from '@/core/admin-table';
import { t, type Locale } from '@/core/i18n';
import type { guestRecordsLoaders } from '@/modules/guest-records/loaders';

type Client = Awaited<ReturnType<typeof guestRecordsLoaders.listAdminClients>>['items'][number];
type Reservation = Awaited<ReturnType<typeof guestRecordsLoaders.listAdminReservations>>['items'][number];
type Invoice = Awaited<ReturnType<typeof guestRecordsLoaders.listAdminInvoices>>['items'][number];
type Quote = Awaited<ReturnType<typeof guestRecordsLoaders.listAdminQuotes>>['items'][number];
type Message = Awaited<ReturnType<typeof guestRecordsLoaders.listAdminMessages>>['items'][number];

const RESERVATION_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'] as const;
const INVOICE_STATUSES = ['draft', 'sent', 'paid', 'overdue', 'cancelled'] as const;
const QUOTE_STATUSES = ['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted'] as const;

const editAndDelete = (lang: Locale) => [
  { kind: 'edit', label: t('common.edit', lang) },
  { kind: 'delete', label: t('common.delete', lang) },
];

const formatDate = (value: unknown) => {
  if (!value) return '—';
  const date = new Date(String(value));
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
};

export const clientTable: AdminTableDescriptor<Client> = {
  columns: ({ lang }) => [
    { key: 'client', label: t('clients.table.client', lang) },
    { key: 'contact', label: t('clients.table.contact', lang) },
    { key: 'company', label: t('clients.table.company', lang) },
    { key: 'tags', label: t('clients.table.tags', lang) },
  ],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (client) => ({
    id: client.id,
    client: `${client.firstName} ${client.lastName}`,
    contact: client.email,
    company: client.company || '—',
    tags: (client.tags || []).join(', ') || '—',
  }),
};

export const reservationTable: AdminTableDescriptor<Reservation> = {
  columns: ({ lang }) => [
    { key: 'type', label: t('reservations.table.type', lang) },
    { key: 'dates', label: t('reservations.table.dates', lang) },
    { key: 'guests', label: t('reservations.table.guests', lang) },
    { key: 'amount', label: t('reservations.table.amount', lang) },
    { key: 'status', label: t('reservations.table.status', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'status',
    label: t('reservations.table.status', lang),
    options: [
      { value: '', label: t('common.all', lang) },
      ...RESERVATION_STATUSES.map((value) => ({ value, label: t(`reservations.status.${value}`, lang) })),
    ],
  }],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (row, { lang }) => ({
    id: row.id,
    type: t(`reservations.type.${row.type}`, lang),
    dates: formatDate(row.startDate) + (row.endDate ? ` → ${formatDate(row.endDate)}` : ''),
    guests: String(row.guestsCount ?? 1),
    amount: row.totalAmount ? `${row.totalAmount} €` : '—',
    status: t(`reservations.status.${row.status}`, lang),
  }),
};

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
    options: [
      { value: '', label: t('common.all', lang) },
      ...INVOICE_STATUSES.map((value) => ({ value, label: t(`invoices.status.${value}`, lang) })),
    ],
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
    options: [
      { value: '', label: t('common.all', lang) },
      ...QUOTE_STATUSES.map((value) => ({ value, label: t(`quotes.status.${value}`, lang) })),
    ],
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

export const messageTable: AdminTableDescriptor<Message> = {
  columns: ({ lang }) => [
    { key: 'sender', label: t('messages.table.sender', lang) },
    { key: 'message', label: t('messages.table.message', lang) },
    { key: 'language', label: t('messages.table.language', lang) },
    { key: 'date', label: t('messages.table.date', lang) },
  ],
  filters: ({ lang }) => [{
    param: 'unread',
    label: t('messages.filterUnread', lang),
    options: [
      { value: '', label: t('messages.filterAll', lang) },
      { value: 'true', label: t('messages.filterUnread', lang) },
    ],
  }],
  rowActions: ({ lang }) => [
    { kind: 'view', label: t('common.view', lang) },
    { kind: 'toggleRead', label: `${t('messages.markRead', lang)} / ${t('messages.markUnread', lang)}` },
    { kind: 'delete', label: t('common.delete', lang) },
  ],
  formatRow: (message) => {
    const created = message.createdAt ? new Date(String(message.createdAt)) : null;
    const date = created && !Number.isNaN(created.getTime())
      ? created.toLocaleDateString('fr-FR', {
          day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
        })
      : '';
    return {
      id: message.id,
      sender: `${message.isRead ? '' : '● '}${message.name} · ${message.email}`,
      message: message.message.length > 80 ? `${message.message.slice(0, 80)}…` : message.message,
      language: message.locale || 'fr',
      date,
    };
  },
};
