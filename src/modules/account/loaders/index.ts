import { and, asc, desc, eq, isNull, sql } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import {
  accountDocumentAccesses,
  blogPosts,
  clients,
  comments,
  contactMessages,
  invoices,
  postReviews,
  quotes,
  reservations,
} from '@/db/schema';
import { invoicingLoaders } from '@/modules/invoicing/loaders';
import type { AccountDocumentAccessEntry } from '../documents';

type Database = typeof defaultDb;

export type AccountLoaderOptions = {
  /** Cancellation is derived by the invoicing domain, never a status filter. */
  isInvoiceCancelled?: (invoiceId: string) => Promise<boolean>;
};

type AccountUser = {
  id: string;
  email: string;
  name?: string | null;
};

/**
 * Lectures de la zone compte. The explicit Account → Customer link is always
 * authoritative. Email is a legacy fallback only, and deliberately matches
 * only Customer records that are not linked to any Account: a stale email
 * match must never expose another Account's Customer.
 */
export function createAccountLoaders(
  database: Database = defaultDb,
  options: AccountLoaderOptions = {},
) {
  const isCancelled = options.isInvoiceCancelled ?? invoicingLoaders.isInvoiceCancelled;

  async function resolveCustomer(user: AccountUser) {
    const [byId] = await database
      .select()
      .from(clients)
      .where(eq(clients.userId, user.id))
      .orderBy(desc(clients.createdAt))
      .limit(1);
    if (byId) return byId;

    const [byEmail] = await database
      .select()
      .from(clients)
      .where(and(
        isNull(clients.userId),
        eq(sql`lower(${clients.email})`, sql`lower(${user.email})`),
      ))
      .orderBy(desc(clients.createdAt))
      .limit(1);
    return byEmail ?? null;
  }

  return {
    resolveCustomer,

    async recordDocumentAccess(entry: AccountDocumentAccessEntry) {
      await database.insert(accountDocumentAccesses).values({
        accountId: entry.accountId,
        customerId: entry.customerId,
        invoiceId: entry.invoiceId,
        outcome: entry.outcome,
        occurredAt: new Date(),
      });
      return entry;
    },

    async getDocumentAccesses(invoiceId: string) {
      return database
        .select()
        .from(accountDocumentAccesses)
        .where(eq(accountDocumentAccesses.invoiceId, invoiceId))
        .orderBy(asc(accountDocumentAccesses.occurredAt), asc(accountDocumentAccesses.id));
    },

    async overview(user: AccountUser) {
      const client = await resolveCustomer(user);

      const [
        invoiceRows,
        quoteRows,
        reservationRows,
        commentRows,
        postReviewRows,
        messageRows,
      ] = await Promise.all([
        database
          .select({
            id: invoices.id,
            invoiceNumber: invoices.invoiceNumber,
            status: invoices.status,
            issueDate: invoices.issueDate,
            dueDate: invoices.dueDate,
            total: invoices.total,
          })
          .from(invoices)
          .where(client ? eq(invoices.clientId, client.id) : sql`false`)
          .orderBy(desc(invoices.createdAt)),
        database
          .select({
            id: quotes.id,
            quoteNumber: quotes.quoteNumber,
            status: quotes.status,
            issueDate: quotes.issueDate,
            validUntil: quotes.validUntil,
            total: quotes.total,
          })
          .from(quotes)
          .where(client ? eq(quotes.clientId, client.id) : sql`false`)
          .orderBy(desc(quotes.createdAt)),
        database
          .select({
            id: reservations.id,
            type: reservations.type,
            status: reservations.status,
            startDate: reservations.startDate,
            endDate: reservations.endDate,
            guestsCount: reservations.guestsCount,
            totalAmount: reservations.totalAmount,
          })
          .from(reservations)
          .where(client ? eq(reservations.clientId, client.id) : sql`false`)
          .orderBy(desc(reservations.createdAt)),
        database
          .select({
            id: comments.id,
            postSlug: blogPosts.slug,
            authorName: comments.authorName,
            content: comments.content,
            createdAt: comments.createdAt,
          })
          .from(comments)
          .innerJoin(blogPosts, eq(comments.postId, blogPosts.id))
          .where(and(
            eq(comments.moderationState, 'approved'),
            // Email is self-declared; only the session-backed Account owns a comment.
            // Legacy rows without an author id stay invisible rather than leaking
            // to anyone who shares their address.
            eq(comments.authorId, user.id),
          ))
          .orderBy(desc(comments.createdAt)),
        database
          .select({
            id: postReviews.id,
            targetSlug: blogPosts.slug,
            rating: postReviews.rating,
            body: postReviews.body,
            moderationState: postReviews.moderationState,
            createdAt: postReviews.createdAt,
          })
          .from(postReviews)
          .innerJoin(blogPosts, eq(postReviews.postId, blogPosts.id))
          .where(eq(postReviews.authorId, user.id))
          .orderBy(desc(postReviews.createdAt)),
        database
          .select({
            id: contactMessages.id,
            name: contactMessages.name,
            message: contactMessages.message,
            isRead: contactMessages.isRead,
            createdAt: contactMessages.createdAt,
          })
          .from(contactMessages)
          // Contact messages are submitted anonymously: only an explicit Account
          // link recorded at submission time may surface them. No email fallback.
          .where(eq(contactMessages.userId, user.id))
          .orderBy(desc(contactMessages.createdAt)),
      ]);

      // Every invoice is shown, whatever its status: cancellation is a derived
      // fact from the correction journal, not a filter on the immutable row.
      const cancelled = await Promise.all(invoiceRows.map((row) => isCancelled(row.id)));

      return {
        client,
        invoices: invoiceRows.map((row, index) => ({
          id: row.id,
          invoiceNumber: row.invoiceNumber,
          status: row.status,
          cancelled: cancelled[index],
          issueDate: row.issueDate,
          dueDate: row.dueDate,
          total: row.total,
        })),
        quotes: quoteRows.map((row) => ({
          id: row.id,
          quoteNumber: row.quoteNumber,
          status: row.status,
          issueDate: row.issueDate,
          validUntil: row.validUntil,
          total: row.total,
        })),
        reservations: reservationRows.map((row) => ({
          id: row.id,
          type: row.type,
          status: row.status,
          startDate: row.startDate,
          endDate: row.endDate,
          guestsCount: row.guestsCount,
          totalAmount: row.totalAmount,
        })),
        comments: commentRows.map((row) => ({
          id: row.id,
          postSlug: row.postSlug,
          authorName: row.authorName,
          content: row.content,
          createdAt: row.createdAt,
        })),
        reviews: postReviewRows
          .map((row) => ({ ...row, targetType: 'post' as const }))
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .map((row) => ({
            id: row.id,
            targetType: row.targetType,
            targetSlug: row.targetSlug,
            rating: row.rating,
            body: row.body,
            moderationState: row.moderationState,
            createdAt: row.createdAt,
          })),
        messages: messageRows.map((row) => ({
          id: row.id,
          name: row.name,
          message: row.message,
          isRead: row.isRead,
          createdAt: row.createdAt,
        })),
      };
    },
  };
}

export const accountLoaders = createAccountLoaders();
