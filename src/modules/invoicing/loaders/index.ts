import { and, asc, count, desc, eq, ilike, lte, or, sql } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import {
  invoices, invoiceEvents, invoiceSnapshots, invoiceDocuments, invoiceArchive, creditNotes, quotes,
  INVOICE_STATUSES, QUOTE_STATUSES,
} from '@/db/schema';
import { escapeLikePattern, paginate } from '@/core/localized-read';
import { createFileDocumentStore, type InvoiceDocumentStore } from '../emission';
import {
  INVOICE_RETENTION_YEARS,
  invoiceRetentionUntil,
  type CreditNoteSnapshotData,
  type InvoiceSnapshotData,
} from '../domain';

type Database = typeof defaultDb;
type ListOptions = { search?: string; page?: number; limit?: number };

function allowedStatus<T extends string>(value: string | undefined, values: readonly T[]): T | undefined {
  return value && values.includes(value as T) ? (value as T) : undefined;
}

function pagedTotal(value: number | undefined, limit: number, page: number) {
  const total = value ?? 0;
  return { total, page, totalPages: Math.ceil(total / limit) };
}

export function createInvoicingLoaders(
  database: Database = defaultDb,
  options: { documentStore?: InvoiceDocumentStore } = {},
) {
  const store = options.documentStore ?? createFileDocumentStore();

  return {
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

      return { items, ...pagedTotal(total?.value, limit, page) };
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

      return { items, ...pagedTotal(total?.value, limit, page) };
    },

    async getInvoice(invoiceId: string) {
      const [invoice] = await database.select().from(invoices).where(eq(invoices.id, invoiceId));
      return invoice ?? null;
    },

    /** The frozen document, never recomputed from the mutable Customer row. */
    async getInvoiceSnapshot(invoiceId: string): Promise<InvoiceSnapshotData | null> {
      const [row] = await database
        .select()
        .from(invoiceSnapshots)
        .where(eq(invoiceSnapshots.invoiceId, invoiceId));
      return (row?.data as InvoiceSnapshotData | undefined) ?? null;
    },

    /** Metadata of the emitted document, never regenerated from mutable data. */
    async getInvoiceDocument(invoiceId: string) {
      const [row] = await database
        .select()
        .from(invoiceDocuments)
        .where(eq(invoiceDocuments.invoiceId, invoiceId));
      return row ?? null;
    },

    /**
     * The hook for the print/preview/email work (ticket 05): it exposes the
     * stored bytes of one already-emitted document. No rendering or delivery
     * happens here.
     */
    async getInvoiceDocumentFiles(invoiceId: string) {
      const record = await this.getInvoiceDocument(invoiceId);
      if (!record) return null;
      const [pdf, xml] = await Promise.all([
        store.read(record.pdfStorageKey),
        store.read(record.xmlStorageKey),
      ]);
      if (!pdf || !xml) return null;
      return { pdf, xml, record };
    },

    async getCreditNote(creditNoteId: string) {
      const [row] = await database
        .select()
        .from(creditNotes)
        .where(eq(creditNotes.id, creditNoteId));
      return row ?? null;
    },

    /** Every correction of an invoice, in numbering order. */
    async getCreditNotesForInvoice(invoiceId: string) {
      return database
        .select()
        .from(creditNotes)
        .where(eq(creditNotes.originalInvoiceId, invoiceId))
        .orderBy(creditNotes.sequence);
    },

    /** The correction's frozen reference and copy of the original document. */
    async getCreditNoteSnapshot(creditNoteId: string): Promise<CreditNoteSnapshotData | null> {
      const [row] = await database
        .select()
        .from(creditNotes)
        .where(eq(creditNotes.id, creditNoteId));
      return (row?.data as CreditNoteSnapshotData | undefined) ?? null;
    },

    /** The append-only lifecycle journal of one invoice, oldest event first. */
    async getInvoiceEvents(invoiceId: string) {
      return database
        .select()
        .from(invoiceEvents)
        .where(eq(invoiceEvents.invoiceId, invoiceId))
        .orderBy(asc(invoiceEvents.occurredAt), asc(invoiceEvents.id));
    },

    /** Cancellation is derived: the original row is never marked as such. */
    async isInvoiceCancelled(invoiceId: string): Promise<boolean> {
      const rows = await database
        .select({ id: creditNotes.id })
        .from(creditNotes)
        .where(and(
          eq(creditNotes.originalInvoiceId, invoiceId),
          eq(creditNotes.kind, 'cancellation'),
        ))
        .limit(1);
      return rows.length > 0;
    },

    // =====================================================
    // TEN-YEAR INTERMEDIATE ARCHIVE
    // =====================================================

    async getInvoiceArchive(invoiceId: string) {
      const [row] = await database
        .select()
        .from(invoiceArchive)
        .where(eq(invoiceArchive.invoiceId, invoiceId));
      return row ?? null;
    },

    /** Active invoices whose ten-year retention deadline has already passed. */
    async listInvoicesPastRetention(now: Date = new Date()) {
      const today = now.toISOString().slice(0, 10);
      return database
        .select({
          invoiceId: invoiceArchive.invoiceId,
          retentionUntil: invoiceArchive.retentionUntil,
        })
        .from(invoiceArchive)
        .where(and(
          eq(invoiceArchive.archiveState, 'active'),
          lte(invoiceArchive.retentionUntil, today),
        ))
        .orderBy(asc(invoiceArchive.retentionUntil));
    },

    /** Retention metadata is created once and never recomputed. */
    async ensureInvoiceArchive(invoiceId: string) {
      const existing = await this.getInvoiceArchive(invoiceId);
      if (existing) return existing;
      const invoice = await this.getInvoice(invoiceId);
      if (!invoice) return null;
      try {
        await database.insert(invoiceArchive).values({
          invoiceId,
          retentionUntil: invoiceRetentionUntil(invoice.issueDate),
          retentionYears: INVOICE_RETENTION_YEARS,
        });
      } catch (error) {
        // A concurrent writer may have created the single row first.
        if ((error as { code?: string })?.code !== '23505') throw error;
      }
      return this.getInvoiceArchive(invoiceId);
    },

    /**
     * Moves the metadata into the restricted intermediate archive. The invoice
     * and its emitted document are never updated or deleted, so the ten-year
     * trace and the customer's deletion right can coexist.
     */
    async archiveInvoice(invoiceId: string, archivedAt: Date = new Date()) {
      await this.ensureInvoiceArchive(invoiceId);
      const [row] = await database
        .update(invoiceArchive)
        .set({
          archiveState: 'intermediate_archive',
          archivedAt,
          updatedAt: archivedAt,
        })
        .where(eq(invoiceArchive.invoiceId, invoiceId))
        .returning();
      return row ?? null;
    },
  };
}

export const invoicingLoaders = createInvoicingLoaders();
