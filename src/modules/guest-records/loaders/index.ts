import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { clients, contactMessages, invoices, quotes, reservations } from '@/db/schema';
import { escapeLikePattern, paginate } from '@/core/localized-read';

type Database = typeof defaultDb;
type ListOptions = { search?: string; page?: number; limit?: number };

type ReservationStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';
type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'converted';

const RESERVATION_STATUSES: readonly ReservationStatus[] = ['pending', 'confirmed', 'cancelled', 'completed'];
const INVOICE_STATUSES: readonly InvoiceStatus[] = ['draft', 'sent', 'paid', 'overdue', 'cancelled'];
const QUOTE_STATUSES: readonly QuoteStatus[] = ['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted'];

function allowedStatus<T extends string>(value: string | undefined, values: readonly T[]): T | undefined {
  return value && values.includes(value as T) ? (value as T) : undefined;
}

function pagedTotal(value: number | undefined, limit: number, page: number) {
  const total = value ?? 0;
  return { total, page, totalPages: Math.ceil(total / limit) };
}

export function createGuestRecordsLoaders(database: Database = defaultDb) {
  return {
    async listAdminClients(options: ListOptions = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const condition = query
        ? or(
            ilike(clients.firstName, `%${query}%`),
            ilike(clients.lastName, `%${query}%`),
            ilike(clients.email, `%${query}%`),
            ilike(clients.company, `%${query}%`),
          )
        : undefined;

      const items = await database
        .select()
        .from(clients)
        .where(condition)
        .orderBy(desc(clients.createdAt))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(clients).where(condition);

      return {
        items,
        ...pagedTotal(total?.value, limit, page),
      };
    },

    async listAdminReservations(options: ListOptions & { status?: string } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const status = allowedStatus(options.status, RESERVATION_STATUSES);
      const conditions = [
        status ? eq(reservations.status, status) : undefined,
        query ? or(
          ilike(sql`${reservations.type}::text`, `%${query}%`),
          ilike(sql`${reservations.status}::text`, `%${query}%`),
          ilike(reservations.specialRequests, `%${query}%`),
          ilike(reservations.notes, `%${query}%`),
        ) : undefined,
      ];
      const condition = conditions.some(Boolean) ? and(...conditions) : undefined;

      const items = await database
        .select()
        .from(reservations)
        .where(condition)
        .orderBy(desc(reservations.createdAt))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(reservations).where(condition);

      return {
        items,
        ...pagedTotal(total?.value, limit, page),
      };
    },

    async listAdminInvoices(options: ListOptions & { status?: string } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const status = allowedStatus(options.status, INVOICE_STATUSES);
      const conditions = [
        status ? eq(invoices.status, status) : undefined,
        query ? or(
          ilike(invoices.invoiceNumber, `%${query}%`),
          ilike(invoices.notes, `%${query}%`),
          ilike(sql`${invoices.clientId}::text`, `%${query}%`),
        ) : undefined,
      ];
      const condition = conditions.some(Boolean) ? and(...conditions) : undefined;

      const items = await database
        .select()
        .from(invoices)
        .where(condition)
        .orderBy(desc(invoices.createdAt))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(invoices).where(condition);

      return {
        items,
        ...pagedTotal(total?.value, limit, page),
      };
    },

    async listAdminQuotes(options: ListOptions & { status?: string } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const status = allowedStatus(options.status, QUOTE_STATUSES);
      const conditions = [
        status ? eq(quotes.status, status) : undefined,
        query ? or(
          ilike(quotes.quoteNumber, `%${query}%`),
          ilike(quotes.notes, `%${query}%`),
          ilike(sql`${quotes.clientId}::text`, `%${query}%`),
        ) : undefined,
      ];
      const condition = conditions.some(Boolean) ? and(...conditions) : undefined;

      const items = await database
        .select()
        .from(quotes)
        .where(condition)
        .orderBy(desc(quotes.createdAt))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(quotes).where(condition);

      return {
        items,
        ...pagedTotal(total?.value, limit, page),
      };
    },

    async listAdminMessages(options: ListOptions & { unreadOnly?: boolean } = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const query = escapeLikePattern(options.search?.trim() ?? '');
      const conditions = [
        options.unreadOnly ? eq(contactMessages.isRead, false) : undefined,
        query ? or(
          ilike(contactMessages.name, `%${query}%`),
          ilike(contactMessages.email, `%${query}%`),
          ilike(contactMessages.message, `%${query}%`),
        ) : undefined,
      ];
      const condition = conditions.some(Boolean) ? and(...conditions) : undefined;

      const items = await database
        .select()
        .from(contactMessages)
        .where(condition)
        .orderBy(desc(contactMessages.createdAt))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(contactMessages).where(condition);

      return {
        items,
        ...pagedTotal(total?.value, limit, page),
      };
    },
  };
}

export const guestRecordsLoaders = createGuestRecordsLoaders();
