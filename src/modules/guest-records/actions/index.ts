import { defineAction } from 'astro:actions';
import { z } from 'astro/zod';
import { count, desc, eq, ilike, or } from 'drizzle-orm';
import { db } from '@/db';
import * as schema from '@/db/schema';
import {
  adminGuard, datetimeField, emailField, escapeLikePattern,
  paginate, paginationInput, uuidField,
} from '@/core/action-contract';
import { freshness } from '@/core/freshness';

async function pagedList(table: any, conditions: any, orderColumn: any, page: number, limit: number) {
  const { offset } = paginate(page, limit);
  const rows = await db.select().from(table).where(conditions)
    .orderBy(desc(orderColumn)).limit(limit).offset(offset);
  const [totalRow] = await db.select({ value: count() }).from(table).where(conditions);
  const total = totalRow?.value ?? 0;
  return { items: rows, total, page, totalPages: Math.ceil(total / limit) };
}

export const guestRecordsActions = {

  // CLIENTS CRM
  // -------------------------------------------------
  listClients: defineAction({
    input: z.object({ ...paginationInput, search: z.string().optional() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const searchCondition = input.search
        ? or(
            ilike(schema.clients.firstName, `%${escapeLikePattern(input.search)}%`),
            ilike(schema.clients.lastName, `%${escapeLikePattern(input.search)}%`),
            ilike(schema.clients.email, `%${escapeLikePattern(input.search)}%`),
          )
        : undefined;
      return pagedList(schema.clients, searchCondition, schema.clients.createdAt, input.page, input.limit);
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
  saveReservation: defineAction({
    input: z.object({
      id: uuidField.optional(),
      clientId: uuidField.nullable().optional(),
      type: z.enum(['room', 'restaurant']),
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

  // Invoice and quote actions are owned by the invoicing domain.

  // -------------------------------------------------
  // CONTACT MESSAGES (admin)
  // -------------------------------------------------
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

