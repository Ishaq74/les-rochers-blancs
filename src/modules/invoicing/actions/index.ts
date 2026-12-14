import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { and, eq, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { db as defaultDb } from '@/db';
import * as schema from '@/db/schema';
import { adminGuard, dateField, localeField, uuidField } from '@/core/action-contract';
import { freshness } from '@/core/freshness';
import type { EmailPayload } from '@/smtp';
import {
  buildCreditNoteSnapshot,
  buildInvoiceEvent,
  buildInvoiceSnapshot,
  formatInvoiceNumber,
  isInvoiceIssued,
  isQuoteLocked,
  originalInvoiceReference,
  type CustomerIdentity,
  type InvoiceEventInput,
  type InvoiceSnapshotData,
} from '../domain';
import {
  InvalidInvoiceDocumentError,
  createFileDocumentStore,
  documentStorageKeys,
  generateInvoiceDocument,
  issuerFromEnvironment,
  type EmissionIssuer,
  type GeneratedInvoiceDocument,
  type InvoiceDocumentStore,
} from '../emission';
import { createInvoiceDelivery, InvoiceDeliveryError } from '../delivery';
import { createInvoicingLoaders } from '../loaders';

type Database = typeof defaultDb;
type Tx = any;
type InvoicingActionsOptions = {
  documentStore?: InvoiceDocumentStore;
  issuer?: EmissionIssuer;
  sendEmail?: (payload: EmailPayload) => Promise<void>;
};
const SERIES = 'F';
const DAY = 24 * 60 * 60 * 1000;

const lineInput = z.object({
  description: z.string().min(1),
  quantity: z.string().default('1'),
  unitPrice: z.string(),
  taxRate: z.string().default('20'),
  total: z.string(),
  sortOrder: z.number().int().default(0),
});

/** Atomic per-(series, year) allocation. The RETURNING row is the claimed number. */
async function allocateSequence(tx: Tx, year: number): Promise<number> {
  const [row] = await tx.insert(schema.invoiceSequences)
    .values({ series: SERIES, year, lastNumber: 1 })
    .onConflictDoUpdate({
      target: [schema.invoiceSequences.series, schema.invoiceSequences.year],
      set: { lastNumber: sql`${schema.invoiceSequences.lastNumber} + 1`, updatedAt: new Date() },
    })
    .returning({ lastNumber: schema.invoiceSequences.lastNumber });
  return row.lastNumber;
}

function defaultDueDate(issueDate: string): string {
  const parsed = Date.parse(`${issueDate}T00:00:00Z`);
  return new Date(Number.isNaN(parsed) ? Date.now() : parsed + 30 * DAY).toISOString().slice(0, 10);
}

async function customerIdentity(tx: Tx, clientId: string | null): Promise<CustomerIdentity | null> {
  if (!clientId) return null;
  const [customer] = await tx.select().from(schema.clients).where(eq(schema.clients.id, clientId));
  if (!customer) return null;
  return {
    id: customer.id,
    firstName: customer.firstName,
    lastName: customer.lastName,
    company: customer.company ?? null,
    email: customer.email ?? null,
    phone: customer.phone ?? null,
    address: customer.address ?? null,
    city: customer.city ?? null,
    postalCode: customer.postalCode ?? null,
    country: customer.country ?? null,
  };
}

async function freezeSnapshot(tx: Tx, args: {
  invoice: Record<string, any>;
  lines: Array<Record<string, any>>;
  number: string;
  sequence: number;
  year: number;
  issuedAt: string;
  sourceQuoteId: string | null;
}) {
  const issuedAt = new Date(args.issuedAt);
  const data = buildInvoiceSnapshot({
    number: args.number,
    series: SERIES,
    year: args.year,
    sequence: args.sequence,
    issueDate: String(args.invoice.issueDate).slice(0, 10),
    dueDate: String(args.invoice.dueDate).slice(0, 10),
    issuedAt: args.issuedAt,
    customer: await customerIdentity(tx, args.invoice.clientId ?? null),
    lines: args.lines.map((line) => ({
      description: line.description,
      quantity: String(line.quantity),
      unitPrice: String(line.unitPrice),
      taxRate: String(line.taxRate ?? '0'),
      total: String(line.total),
      sortOrder: line.sortOrder ?? 0,
    })),
    subtotal: String(args.invoice.subtotal ?? '0'),
    taxAmount: String(args.invoice.taxAmount ?? '0'),
    total: String(args.invoice.total ?? '0'),
    notes: args.invoice.notes ?? null,
    sourceQuoteId: args.sourceQuoteId,
  });
  await tx.insert(schema.invoiceSnapshots).values({
    invoiceId: args.invoice.id,
    schemaVersion: 1,
    series: SERIES,
    year: args.year,
    sequence: args.sequence,
    number: args.number,
    issuedAt,
    data,
  });
  return data;
}

async function syncLines(
  tx: Tx,
  table: typeof schema.invoiceItems | typeof schema.quoteItems,
  ownerColumn: any,
  ownerKey: string,
  ownerId: string,
  items: Array<Record<string, unknown>>,
) {
  await tx.delete(table).where(eq(ownerColumn, ownerId));
  if (!items.length) return;
  await tx.insert(table).values(items.map((item) => ({ ...item, [ownerKey]: ownerId })));
}

/** The only journal write: an INSERT, inside the same transaction as its cause. */
async function appendInvoiceEvent(tx: Tx, input: InvoiceEventInput) {
  const event = buildInvoiceEvent(input);
  await tx.insert(schema.invoiceEvents).values({
    invoiceId: event.invoiceId,
    eventType: event.eventType,
    occurredAt: new Date(event.occurredAt),
    documentNumber: event.documentNumber,
    detail: event.detail,
  });
}

/**
 * Creates a correction document. The original invoice is read but never
 * written: "cancelled" is derived from the existence of a cancellation note,
 * so the issued document keeps its number and its whole content.
 */
async function createCorrection(
  database: Database,
  input: { invoiceId: string; kind?: 'credit' | 'cancellation'; reason?: string; total?: string },
  ctx: { locals: App.Locals },
) {
  adminGuard(ctx);
  const kind = input.kind ?? 'credit';
  return database.transaction(async (tx: Tx) => {
    const [invoice] = await tx.select().from(schema.invoices)
      .where(eq(schema.invoices.id, input.invoiceId));
    if (!invoice) throw new ActionError({ code: 'NOT_FOUND', message: 'Invoice not found' });
    if (!isInvoiceIssued(invoice.status)) {
      throw new ActionError({ code: 'CONFLICT', message: 'Only an issued invoice can be corrected' });
    }

    // The frozen snapshot is authoritative for the original number and date.
    const [snapshotRow] = await tx.select().from(schema.invoiceSnapshots)
      .where(eq(schema.invoiceSnapshots.invoiceId, invoice.id));
    const originalDocument = (snapshotRow?.data as InvoiceSnapshotData | undefined) ?? null;
    const reference = originalInvoiceReference(invoice, originalDocument);

    if (kind === 'cancellation') {
      const [existing] = await tx.select().from(schema.creditNotes)
        .where(and(
          eq(schema.creditNotes.originalInvoiceId, invoice.id),
          eq(schema.creditNotes.kind, 'cancellation'),
        ));
      if (existing) {
        throw new ActionError({ code: 'CONFLICT', message: 'Invoice already cancelled' });
      }
    }

    // A correction continues the series of the document it corrects; the
    // allocator only ever moves forward, so the number is never reused.
    const year = Number(reference.issueDate.slice(0, 4));
    const sequence = await allocateSequence(tx, year);
    const number = formatInvoiceNumber(SERIES, year, sequence);
    const issuedAt = new Date().toISOString();
    const total = input.total ?? originalDocument?.total ?? String(invoice.total);
    const data = buildCreditNoteSnapshot({
      number, series: SERIES, year, sequence, kind, issuedAt,
      reason: input.reason ?? null, total,
      original: { ...reference, document: originalDocument },
    });

    let note: { id: string };
    try {
      [note] = await tx.insert(schema.creditNotes).values({
        number,
        series: SERIES,
        year,
        sequence,
        originalInvoiceId: reference.id,
        originalInvoiceNumber: reference.number,
        originalInvoiceDate: reference.issueDate,
        kind,
        reason: input.reason ?? null,
        total,
        issuedAt: new Date(issuedAt),
        data,
      }).returning({ id: schema.creditNotes.id });
    } catch (error) {
      // The partial unique index settles a concurrent double cancellation.
      if ((error as { code?: string })?.code === '23505') {
        throw new ActionError({ code: 'CONFLICT', message: 'Correction already exists' });
      }
      throw error;
    }

    await appendInvoiceEvent(tx, {
      invoiceId: invoice.id,
      eventType: kind === 'credit' ? 'credit_note' : 'cancelled',
      occurredAt: issuedAt,
      documentNumber: number,
      detail: input.reason ?? null,
    });

    freshness.declareChange('site');
    return { id: note.id, invoiceNumber: number, number, sequence, kind };
  });
}

export function createInvoicingActions(
  database: Database = defaultDb,
  options: InvoicingActionsOptions = {},
) {
  const store = options.documentStore ?? createFileDocumentStore();
  const issuer = options.issuer ?? issuerFromEnvironment();

  /**
   * The `recordInvoiceSent` journal writer. Shared with the email delivery so
   * a send is journalised through exactly the action from ticket 03, without
   * reaching into Astro's action object at runtime.
   */
  async function recordSent(
    input: { invoiceId: string; detail?: string },
    ctx: { locals: App.Locals },
  ) {
    adminGuard(ctx);
    return database.transaction(async (tx: Tx) => {
      const [invoice] = await tx.select().from(schema.invoices)
        .where(eq(schema.invoices.id, input.invoiceId));
      if (!invoice) throw new ActionError({ code: 'NOT_FOUND', message: 'Invoice not found' });
      if (!isInvoiceIssued(invoice.status)) {
        throw new ActionError({ code: 'CONFLICT', message: 'Only an issued invoice can be sent' });
      }
      const [snapshotRow] = await tx.select().from(schema.invoiceSnapshots)
        .where(eq(schema.invoiceSnapshots.invoiceId, invoice.id));
      const documentNumber = (snapshotRow?.data as InvoiceSnapshotData | undefined)?.number
        ?? invoice.invoiceNumber;
      const occurredAt = new Date().toISOString();
      await appendInvoiceEvent(tx, {
        invoiceId: invoice.id,
        eventType: 'sent',
        occurredAt,
        documentNumber,
        detail: input.detail ?? null,
      });
      return { invoiceId: invoice.id, eventType: 'sent', occurredAt, documentNumber };
    });
  }

  return {
    /** Save a draft only. Issued invoices are never written again. */
    saveInvoice: defineAction({
      input: z.object({
        id: uuidField.optional(),
        invoiceNumber: z.string().optional(),
        clientId: uuidField.nullable().optional(),
        reservationId: uuidField.nullable().optional(),
        issueDate: dateField,
        dueDate: dateField,
        subtotal: z.string().default('0'),
        taxRate: z.string().default('20'),
        taxAmount: z.string().default('0'),
        total: z.string().default('0'),
        notes: z.string().optional(),
        items: z.array(lineInput),
      }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        const { id, invoiceNumber: _manualNumber, items, ...data } = input;
        return database.transaction(async (tx: Tx) => {
          let invoiceId: string;
          if (id) {
            const [existing] = await tx.select().from(schema.invoices).where(eq(schema.invoices.id, id));
            if (!existing) throw new ActionError({ code: 'NOT_FOUND', message: 'Invoice not found' });
            if (isInvoiceIssued(existing.status)) {
              throw new ActionError({ code: 'CONFLICT', message: 'An issued invoice cannot be updated' });
            }
            await tx.update(schema.invoices).set({ ...data, status: 'draft', updatedAt: new Date() })
              .where(eq(schema.invoices.id, id));
            invoiceId = id;
          } else {
            const [row] = await tx.insert(schema.invoices).values({
              ...data,
              status: 'draft',
              invoiceNumber: `DRAFT-${randomUUID()}`,
            }).returning({ id: schema.invoices.id });
            invoiceId = row.id;
          }
          await syncLines(tx, schema.invoiceItems, schema.invoiceItems.invoiceId, 'invoiceId', invoiceId, items);
          freshness.declareChange('site');
          return { id: invoiceId };
        });
      },
    }),

    /** Allocate the number and freeze the document in one transaction. */
    issueInvoice: defineAction({
      input: z.object({ id: uuidField }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        return database.transaction(async (tx: Tx) => {
          const [invoice] = await tx.select().from(schema.invoices).where(eq(schema.invoices.id, input.id));
          if (!invoice) throw new ActionError({ code: 'NOT_FOUND', message: 'Invoice not found' });
          if (isInvoiceIssued(invoice.status)) {
            throw new ActionError({ code: 'CONFLICT', message: 'An issued invoice cannot be issued again' });
          }
          const issueDate = String(invoice.issueDate).slice(0, 10);
          const year = Number(issueDate.slice(0, 4));
          const sequence = await allocateSequence(tx, year);
          const number = formatInvoiceNumber(SERIES, year, sequence);
          const issuedAt = new Date().toISOString();
          const lines = await tx.select().from(schema.invoiceItems)
            .where(eq(schema.invoiceItems.invoiceId, invoice.id));

          await freezeSnapshot(tx, {
            invoice, lines, number, sequence, year, issuedAt, sourceQuoteId: null,
          });
          await tx.update(schema.invoices)
            .set({ invoiceNumber: number, status: 'sent', issueDate, updatedAt: new Date() })
            .where(eq(schema.invoices.id, invoice.id));
          await appendInvoiceEvent(tx, {
            invoiceId: invoice.id, eventType: 'issued', occurredAt: issuedAt, documentNumber: number,
          });
          freshness.declareChange('site');
          return { id: invoice.id, invoiceNumber: number, sequence };
        });
      },
    }),

    /**
     * The single emission pipeline: both the readable PDF/A-3 page and the
     * attached Factur-X XML are generated from the frozen snapshot. Validation
     * is part of emission — an invalid document is withheld, never stored.
     * Nothing is sent to a plateforme agréée and no certification is claimed.
     * The `issued` journal event is written by `issueInvoice`, unchanged.
     */
    emitInvoiceDocument: defineAction({
      input: z.object({ invoiceId: uuidField }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        const [invoice] = await database.select().from(schema.invoices)
          .where(eq(schema.invoices.id, input.invoiceId));
        if (!invoice) throw new ActionError({ code: 'NOT_FOUND', message: 'Invoice not found' });
        if (!isInvoiceIssued(invoice.status)) {
          throw new ActionError({ code: 'CONFLICT', message: 'Only an issued invoice can be emitted' });
        }
        const [existing] = await database.select().from(schema.invoiceDocuments)
          .where(eq(schema.invoiceDocuments.invoiceId, invoice.id));
        if (existing) {
          throw new ActionError({ code: 'CONFLICT', message: 'Invoice document was already emitted' });
        }
        const [snapshotRow] = await database.select().from(schema.invoiceSnapshots)
          .where(eq(schema.invoiceSnapshots.invoiceId, invoice.id));
        if (!snapshotRow) {
          throw new ActionError({ code: 'CONFLICT', message: 'Invoice has no frozen snapshot' });
        }

        let document: GeneratedInvoiceDocument;
        try {
          document = generateInvoiceDocument(snapshotRow.data as InvoiceSnapshotData, issuer);
        } catch (error) {
          if (error instanceof InvalidInvoiceDocumentError) {
            throw new ActionError({ code: 'BAD_REQUEST', message: error.message });
          }
          throw error;
        }

        const keys = documentStorageKeys(snapshotRow.number, document.pdfSha256, document.xmlSha256);
        await store.write(keys.pdf, document.pdf);
        await store.write(keys.xml, Buffer.from(document.xml, 'utf8'));

        let row: { id: string };
        try {
          [row] = await database.insert(schema.invoiceDocuments).values({
            invoiceId: invoice.id,
            schemaVersion: document.schemaVersion,
            profile: document.profileUri,
            formatVersion: document.formatVersion,
            pdfStorageKey: keys.pdf,
            pdfSha256: document.pdfSha256,
            pdfSize: document.pdf.byteLength,
            xmlStorageKey: keys.xml,
            xmlSha256: document.xmlSha256,
            xmlSize: Buffer.byteLength(document.xml, 'utf8'),
            validationReport: document.validation,
          }).returning({ id: schema.invoiceDocuments.id });
        } catch (error) {
          // The unique index settles a concurrent double emission.
          if ((error as { code?: string })?.code === '23505') {
            throw new ActionError({ code: 'CONFLICT', message: 'Invoice document was already emitted' });
          }
          throw error;
        }

        return {
          id: row.id,
          invoiceId: invoice.id,
          number: snapshotRow.number as string,
          profileUri: document.profileUri,
          formatVersion: document.formatVersion,
          pdfStorageKey: keys.pdf,
          xmlStorageKey: keys.xml,
          pdfSha256: document.pdfSha256,
          xmlSha256: document.xmlSha256,
        };
      },
    }),

    deleteInvoice: defineAction({
      input: z.object({ id: uuidField }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        return database.transaction(async (tx: Tx) => {
          const [invoice] = await tx.select().from(schema.invoices).where(eq(schema.invoices.id, input.id));
          if (!invoice) throw new ActionError({ code: 'NOT_FOUND', message: 'Invoice not found' });
          if (isInvoiceIssued(invoice.status)) {
            throw new ActionError({ code: 'CONFLICT', message: 'An issued invoice cannot be deleted' });
          }
          await tx.delete(schema.invoices).where(eq(schema.invoices.id, input.id));
          freshness.declareChange('site');
          return { success: true };
        });
      },
    }),

    /** An avoir: a new numbered document that references the issued invoice. */
    issueCreditNote: defineAction({
      input: z.object({
        invoiceId: uuidField,
        reason: z.string().optional(),
        total: z.string().optional(),
      }),
      handler: (input, ctx) => createCorrection(database, { ...input, kind: 'credit' }, ctx),
    }),

    /** A full cancellation consumes its own number and keeps the original. */
    cancelInvoice: defineAction({
      input: z.object({
        invoiceId: uuidField,
        reason: z.string().optional(),
      }),
      handler: (input, ctx) => createCorrection(
        database, { ...input, kind: 'cancellation' }, ctx,
      ),
    }),

    /**
     * The seam for the email domain (ticket 05): sending produces a journal
     * event, but this action does not send anything itself.
     */
    recordInvoiceSent: defineAction({
      input: z.object({
        invoiceId: uuidField,
        detail: z.string().optional(),
      }),
      handler: recordSent,
    }),

    /**
     * Print/download/email share the snapshot and the emitted bytes. Delivery
     * journals through the `recordInvoiceSent` writer above, and only after
     * the SMTP layer has accepted the message.
     */
    sendInvoiceByEmail: defineAction({
      input: z.object({ invoiceId: uuidField, locale: localeField.optional() }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        const delivery = createInvoiceDelivery({
          loaders: createInvoicingLoaders(database, { documentStore: store }),
          issuer,
          sendEmail: options.sendEmail,
          recordSent: (sent) => recordSent(sent, ctx),
        });
        try {
          return await delivery.sendByEmail(input.invoiceId, input.locale ?? 'fr');
        } catch (error) {
          if (error instanceof InvoiceDeliveryError) {
            const code = error.code === 'NO_SNAPSHOT' || error.code === 'NO_DOCUMENT'
              ? 'CONFLICT' : 'BAD_REQUEST';
            throw new ActionError({ code, message: error.message });
          }
          // A transport failure must not be journalised as a successful send,
          // and its internals must not leak into an admin action response.
          throw new ActionError({ code: 'INTERNAL_SERVER_ERROR', message: 'Invoice email could not be sent' });
        }
      },
    }),

    listInvoiceItems: defineAction({
      input: z.object({ invoiceId: uuidField }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        return database.select().from(schema.invoiceItems)
          .where(eq(schema.invoiceItems.invoiceId, input.invoiceId))
          .orderBy(schema.invoiceItems.sortOrder);
      },
    }),

    /** A quote is editable until conversion; afterwards every write is rejected. */
    saveQuote: defineAction({
      input: z.object({
        id: uuidField.optional(),
        quoteNumber: z.string().min(1),
        clientId: uuidField.nullable().optional(),
        issueDate: dateField,
        validUntil: dateField,
        subtotal: z.string().default('0'),
        taxRate: z.string().default('20'),
        taxAmount: z.string().default('0'),
        total: z.string().default('0'),
        notes: z.string().optional(),
        items: z.array(lineInput),
      }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        const { id, items, ...data } = input;
        return database.transaction(async (tx: Tx) => {
          let quoteId: string;
          if (id) {
            const [existing] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, id));
            if (!existing) throw new ActionError({ code: 'NOT_FOUND', message: 'Quote not found' });
            if (isQuoteLocked(existing)) {
              throw new ActionError({ code: 'CONFLICT', message: 'A converted quote cannot be updated' });
            }
            await tx.update(schema.quotes).set({ ...data, updatedAt: new Date() })
              .where(eq(schema.quotes.id, id));
            quoteId = id;
          } else {
            const [row] = await tx.insert(schema.quotes).values(data)
              .returning({ id: schema.quotes.id });
            quoteId = row.id;
          }
          await syncLines(tx, schema.quoteItems, schema.quoteItems.quoteId, 'quoteId', quoteId, items);
          freshness.declareChange('site');
          return { id: quoteId };
        });
      },
    }),

    deleteQuote: defineAction({
      input: z.object({ id: uuidField }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        return database.transaction(async (tx: Tx) => {
          const [quote] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, input.id));
          if (!quote) throw new ActionError({ code: 'NOT_FOUND', message: 'Quote not found' });
          if (isQuoteLocked(quote)) {
            throw new ActionError({ code: 'CONFLICT', message: 'A converted quote cannot be deleted' });
          }
          await tx.delete(schema.quotes).where(eq(schema.quotes.id, input.id));
          freshness.declareChange('site');
          return { success: true };
        });
      },
    }),

    listQuoteItems: defineAction({
      input: z.object({ quoteId: uuidField }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        return database.select().from(schema.quoteItems)
          .where(eq(schema.quoteItems.quoteId, input.quoteId))
          .orderBy(schema.quoteItems.sortOrder);
      },
    }),

    /** Conversion emits a NEW issued invoice and locks the source quote. */
    convertQuoteToInvoice: defineAction({
      input: z.object({ quoteId: uuidField, dueDate: dateField.optional() }),
      handler: async (input, ctx) => {
        adminGuard(ctx);
        return database.transaction(async (tx: Tx) => {
          const [quote] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, input.quoteId));
          if (!quote) throw new ActionError({ code: 'NOT_FOUND', message: 'Quote not found' });
          if (isQuoteLocked(quote)) {
            throw new ActionError({ code: 'CONFLICT', message: 'Quote already converted' });
          }
          const issueDate = String(quote.issueDate).slice(0, 10);
          const year = Number(issueDate.slice(0, 4));
          const dueDate = input.dueDate ?? defaultDueDate(issueDate);
          const sequence = await allocateSequence(tx, year);
          const number = formatInvoiceNumber(SERIES, year, sequence);
          const issuedAt = new Date().toISOString();
          const items = await tx.select().from(schema.quoteItems)
            .where(eq(schema.quoteItems.quoteId, quote.id));

          const [invoice] = await tx.insert(schema.invoices).values({
            invoiceNumber: number,
            clientId: quote.clientId,
            status: 'sent',
            issueDate,
            dueDate,
            subtotal: quote.subtotal,
            taxRate: quote.taxRate,
            taxAmount: quote.taxAmount,
            total: quote.total,
            notes: quote.notes,
          }).returning({ id: schema.invoices.id });

          if (items.length) {
            await tx.insert(schema.invoiceItems).values((items as any[]).map((item) => ({
              invoiceId: invoice.id,
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              taxRate: item.taxRate,
              total: item.total,
              sortOrder: item.sortOrder,
            })));
          }

          await freezeSnapshot(tx, {
            invoice: { ...quote, id: invoice.id, dueDate },
            lines: items,
            number, sequence, year, issuedAt,
            sourceQuoteId: quote.id,
          });

          const updated = await tx.update(schema.quotes).set({
            status: 'converted',
            convertedInvoiceId: invoice.id,
            updatedAt: new Date(),
          }).where(
            and(eq(schema.quotes.id, quote.id), sql`${schema.quotes.convertedInvoiceId} is null`),
          ).returning({ id: schema.quotes.id });
          if (!updated.length) {
            throw new ActionError({ code: 'CONFLICT', message: 'Quote already converted' });
          }

          await appendInvoiceEvent(tx, {
            invoiceId: invoice.id, eventType: 'issued', occurredAt: issuedAt, documentNumber: number,
          });

          freshness.declareChange('site');
          return { invoiceId: invoice.id, invoiceNumber: number, sequence };
        });
      },
    }),
  };
}

export const invoicingActions = createInvoicingActions();
