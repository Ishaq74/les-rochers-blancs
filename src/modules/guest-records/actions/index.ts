import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { and, count, desc, eq, ilike, or, sql } from 'drizzle-orm';
import { db } from '@/db';
import * as schema from '@/db/schema';
import {
  adminGuard, dateField, datetimeField, emailField, escapeLikePattern,
  paginate, paginationInput, uuidField,
} from '@/core/action-contract';
import { freshness } from '@/core/freshness';

export const guestRecordsActions = {

  // CLIENTS CRM
  // -------------------------------------------------
  listClients: defineAction({
    input: z.object({ ...paginationInput, search: z.string().optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { offset, limit } = paginate(input.page, input.limit);
      const searchCondition = input.search
        ? or(
            ilike(schema.clients.firstName, `%${escapeLikePattern(input.search)}%`),
            ilike(schema.clients.lastName, `%${escapeLikePattern(input.search)}%`),
            ilike(schema.clients.email, `%${escapeLikePattern(input.search)}%`),
          )
        : undefined;
      const rows = await db.select().from(schema.clients).where(searchCondition)
        .orderBy(desc(schema.clients.createdAt)).limit(limit).offset(offset);
      const [total] = await db.select({ value: count() }).from(schema.clients).where(searchCondition);
      return { items: rows, total: total.value, page: input.page, totalPages: Math.ceil(total.value / input.limit) };
    },
  }),

  saveClient: defineAction({
    input: z.object({
      id: uuidField.optional(),
      firstName: z.string().min(1),
      lastName: z.string().min(1),
      email: emailField,
      phone: z.string().optional(),
      company: z.string().optional(),
      address: z.string().optional(),
      city: z.string().optional(),
      postalCode: z.string().optional(),
      country: z.string().default('France'),
      notes: z.string().optional(),
      tags: z.array(z.string()).optional(),
      isActive: z.boolean().default(true),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { id, ...data } = input;
      if (id) {
        await db.update(schema.clients).set({ ...data, updatedAt: new Date() }).where(eq(schema.clients.id, id));
        return { id };
      }
      const [row] = await db.insert(schema.clients).values(data).returning({ id: schema.clients.id });
      freshness.declareChange('site');
      return { id: row.id };
    },
  }),

  deleteClient: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.clients).where(eq(schema.clients.id, input.id));
      freshness.declareChange('site');
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // RESERVATIONS
  // -------------------------------------------------
  listReservations: defineAction({
    input: z.object({ ...paginationInput, status: z.enum(['pending', 'confirmed', 'cancelled', 'completed']).optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { offset, limit } = paginate(input.page, input.limit);
      const conditions = input.status ? eq(schema.reservations.status, input.status) : undefined;
      const rows = await db.select().from(schema.reservations).where(conditions)
        .orderBy(desc(schema.reservations.createdAt)).limit(limit).offset(offset);
      const [total] = await db.select({ value: count() }).from(schema.reservations).where(conditions);
      return { items: rows, total: total.value, page: input.page, totalPages: Math.ceil(total.value / input.limit) };
    },
  }),

  saveReservation: defineAction({
    input: z.object({
      id: uuidField.optional(),
      clientId: uuidField.nullable().optional(),
      type: z.enum(['room', 'restaurant', 'service']),
      referenceId: uuidField.nullable().optional(),
      status: z.enum(['pending', 'confirmed', 'cancelled', 'completed']).default('pending'),
      startDate: datetimeField,
      endDate: datetimeField.nullable().optional(),
      guestsCount: z.number().int().positive().default(1),
      specialRequests: z.string().optional(),
      totalAmount: z.string().nullable().optional(),
      notes: z.string().optional(),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { id, startDate, endDate, ...rest } = input;
      const data = { ...rest, startDate: new Date(startDate), endDate: endDate ? new Date(endDate) : null };
      if (id) {
        await db.update(schema.reservations).set({ ...data, updatedAt: new Date() }).where(eq(schema.reservations.id, id));
        return { id };
      }
      const [row] = await db.insert(schema.reservations).values(data).returning({ id: schema.reservations.id });
      freshness.declareChange('site');
      return { id: row.id };
    },
  }),

  deleteReservation: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.reservations).where(eq(schema.reservations.id, input.id));
      freshness.declareChange('site');
      return { success: true };
    },
  }),

  // -------------------------------------------------
  // INVOICES
  // -------------------------------------------------
  listInvoices: defineAction({
    input: z.object({ ...paginationInput, status: z.enum(['draft', 'sent', 'paid', 'overdue', 'cancelled']).optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { offset, limit } = paginate(input.page, input.limit);
      const conditions = input.status ? eq(schema.invoices.status, input.status) : undefined;
      const rows = await db.select().from(schema.invoices).where(conditions)
        .orderBy(desc(schema.invoices.createdAt)).limit(limit).offset(offset);
      const [total] = await db.select({ value: count() }).from(schema.invoices).where(conditions);
      return { items: rows, total: total.value, page: input.page, totalPages: Math.ceil(total.value / input.limit) };
    },
  }),

  saveInvoice: defineAction({
    input: z.object({
      id: uuidField.optional(),
      invoiceNumber: z.string().min(1),
      clientId: uuidField.nullable().optional(),
      reservationId: uuidField.nullable().optional(),
      status: z.enum(['draft', 'sent', 'paid', 'overdue', 'cancelled']).default('draft'),
      issueDate: dateField,
      dueDate: dateField,
      subtotal: z.string().default('0'),
      taxRate: z.string().default('20'),
      taxAmount: z.string().default('0'),
      total: z.string().default('0'),
      notes: z.string().optional(),
      items: z.array(z.object({
        description: z.string().min(1),
        quantity: z.string().default('1'),
        unitPrice: z.string(),
        total: z.string(),
        sortOrder: z.number().int().default(0),
      })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { items, id, ...data } = input;
      return db.transaction(async (tx) => {
        let invoiceId: string;

        if (id) {
          await tx.update(schema.invoices).set({ ...data, updatedAt: new Date() }).where(eq(schema.invoices.id, id));
          invoiceId = id;
          await tx.delete(schema.invoiceItems).where(eq(schema.invoiceItems.invoiceId, id));
        } else {
          const [row] = await tx.insert(schema.invoices).values(data).returning({ id: schema.invoices.id });
          invoiceId = row.id;
        }

        if (items.length > 0) {
          await tx.insert(schema.invoiceItems).values(
            items.map(item => ({ ...item, invoiceId }))
          );
        }

        freshness.declareChange('site');

        return { id: invoiceId };
      });
    },
  }),

  deleteInvoice: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.invoices).where(eq(schema.invoices.id, input.id));
      freshness.declareChange('site');
      return { success: true };
    },
  }),

  listInvoiceItems: defineAction({
    input: z.object({ invoiceId: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return db.select().from(schema.invoiceItems).where(eq(schema.invoiceItems.invoiceId, input.invoiceId)).orderBy(schema.invoiceItems.sortOrder);
    },
  }),

  // -------------------------------------------------
  // QUOTES
  // -------------------------------------------------
  listQuotes: defineAction({
    input: z.object({ ...paginationInput, status: z.enum(['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted']).optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { offset, limit } = paginate(input.page, input.limit);
      const conditions = input.status ? eq(schema.quotes.status, input.status) : undefined;
      const rows = await db.select().from(schema.quotes).where(conditions)
        .orderBy(desc(schema.quotes.createdAt)).limit(limit).offset(offset);
      const [total] = await db.select({ value: count() }).from(schema.quotes).where(conditions);
      return { items: rows, total: total.value, page: input.page, totalPages: Math.ceil(total.value / input.limit) };
    },
  }),

  saveQuote: defineAction({
    input: z.object({
      id: uuidField.optional(),
      quoteNumber: z.string().min(1),
      clientId: uuidField.nullable().optional(),
      status: z.enum(['draft', 'sent', 'accepted', 'rejected', 'expired', 'converted']).default('draft'),
      issueDate: dateField,
      validUntil: dateField,
      subtotal: z.string().default('0'),
      taxRate: z.string().default('20'),
      taxAmount: z.string().default('0'),
      total: z.string().default('0'),
      notes: z.string().optional(),
      items: z.array(z.object({
        description: z.string().min(1),
        quantity: z.string().default('1'),
        unitPrice: z.string(),
        total: z.string(),
        sortOrder: z.number().int().default(0),
      })),
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { items, id, ...data } = input;
      return db.transaction(async (tx) => {
        let quoteId: string;

        if (id) {
          await tx.update(schema.quotes).set({ ...data, updatedAt: new Date() }).where(eq(schema.quotes.id, id));
          quoteId = id;
          await tx.delete(schema.quoteItems).where(eq(schema.quoteItems.quoteId, id));
        } else {
          const [row] = await tx.insert(schema.quotes).values(data).returning({ id: schema.quotes.id });
          quoteId = row.id;
        }

        if (items.length > 0) {
          await tx.insert(schema.quoteItems).values(
            items.map(item => ({ ...item, quoteId }))
          );
        }

        freshness.declareChange('site');

        return { id: quoteId };
      });
    },
  }),

  deleteQuote: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.quotes).where(eq(schema.quotes.id, input.id));
      freshness.declareChange('site');
      return { success: true };
    },
  }),

  listQuoteItems: defineAction({
    input: z.object({ quoteId: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return db.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, input.quoteId)).orderBy(schema.quoteItems.sortOrder);
    },
  }),

  convertQuoteToInvoice: defineAction({
    input: z.object({
      quoteId: uuidField,
      invoiceNumber: z.string().min(1),
      dueDate: dateField,
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      return db.transaction(async (tx) => {
        const [quote] = await tx.select().from(schema.quotes).where(eq(schema.quotes.id, input.quoteId));
        if (!quote) throw new ActionError({ code: 'NOT_FOUND', message: 'Quote not found' });
        if (quote.convertedInvoiceId) throw new ActionError({ code: 'CONFLICT', message: 'Quote already converted' });

        const quoteItemRows = await tx.select().from(schema.quoteItems).where(eq(schema.quoteItems.quoteId, quote.id));

        const [invoice] = await tx.insert(schema.invoices).values({
          invoiceNumber: input.invoiceNumber,
          clientId: quote.clientId,
          status: 'draft',
          issueDate: new Date().toISOString().slice(0, 10),
          dueDate: input.dueDate,
          subtotal: quote.subtotal,
          taxRate: quote.taxRate,
          taxAmount: quote.taxAmount,
          total: quote.total,
          notes: quote.notes,
        }).returning({ id: schema.invoices.id });

        if (quoteItemRows.length > 0) {
          await tx.insert(schema.invoiceItems).values(
            quoteItemRows.map(item => ({
              invoiceId: invoice.id,
              description: item.description,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              total: item.total,
              sortOrder: item.sortOrder,
            }))
          );
        }

        const updated = await tx.update(schema.quotes).set({
          status: 'converted',
          convertedInvoiceId: invoice.id,
          updatedAt: new Date(),
        }).where(
          and(eq(schema.quotes.id, quote.id), sql`${schema.quotes.convertedInvoiceId} is null`)
        ).returning({ id: schema.quotes.id });

        if (updated.length === 0) {
          throw new ActionError({ code: 'CONFLICT', message: 'Quote already converted' });
        }

        return { invoiceId: invoice.id };
      });
    },
  }),

  // -------------------------------------------------
  // CONTACT MESSAGES (admin)
  // -------------------------------------------------
  listContactMessages: defineAction({
    input: z.object({ ...paginationInput, unreadOnly: z.boolean().default(false), search: z.string().optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { offset, limit } = paginate(input.page, input.limit);
      const unreadCond = input.unreadOnly ? eq(schema.contactMessages.isRead, false) : undefined;
      const searchCond = input.search
        ? or(
            ilike(schema.contactMessages.name, `%${input.search}%`),
            ilike(schema.contactMessages.email, `%${input.search}%`),
            ilike(schema.contactMessages.message, `%${input.search}%`),
          )
        : undefined;
      const conditions = unreadCond && searchCond ? and(unreadCond, searchCond) : unreadCond ?? searchCond;
      const rows = await db.select().from(schema.contactMessages).where(conditions)
        .orderBy(desc(schema.contactMessages.createdAt)).limit(limit).offset(offset);
      const [total] = await db.select({ value: count() }).from(schema.contactMessages).where(conditions);
      return { items: rows, total: total.value, page: input.page, totalPages: Math.ceil(total.value / input.limit) };
    },
  }),

  markMessageRead: defineAction({
    input: z.object({ id: uuidField, isRead: z.boolean().default(true) }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.update(schema.contactMessages).set({ isRead: input.isRead }).where(eq(schema.contactMessages.id, input.id));
      freshness.declareChange('site');
      return { success: true };
    },
  }),

  deleteContactMessage: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      await db.delete(schema.contactMessages).where(eq(schema.contactMessages.id, input.id));
      freshness.declareChange('site');
      return { success: true };
    },
  }),

  // -------------------------------------------------
};

