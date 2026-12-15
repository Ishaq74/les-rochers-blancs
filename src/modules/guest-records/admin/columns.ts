import type { AdminTableDescriptor } from '@/core/admin-table';
import { t, type Locale } from '@/core/i18n';
import type { guestRecordsLoaders } from '@/modules/guest-records/loaders';

type Client = Awaited<ReturnType<typeof guestRecordsLoaders.listAdminClients>>['items'][number];
type Reservation = Awaited<ReturnType<typeof guestRecordsLoaders.listAdminReservations>>['items'][number];
type Message = Awaited<ReturnType<typeof guestRecordsLoaders.listAdminMessages>>['items'][number];

const RESERVATION_STATUSES = ['pending', 'confirmed', 'cancelled', 'completed'] as const;
const RESERVATION_TYPES = ['room', 'restaurant', 'formation'] as const;

const typeLabel = (type: string, lang: Locale) =>
  t(`reservations.type.${RESERVATION_TYPES.includes(type as typeof RESERVATION_TYPES[number]) ? type : 'room'}`, lang);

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
    type: typeLabel(row.type, lang),
    dates: formatDate(row.startDate) + (row.endDate ? ` → ${formatDate(row.endDate)}` : ''),
    guests: String(row.guestsCount ?? 1),
    amount: row.totalAmount ? `${row.totalAmount} €` : '—',
    status: t(`reservations.status.${row.status}`, lang),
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
