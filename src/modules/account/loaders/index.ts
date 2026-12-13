import { and, desc, eq, sql } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import {
  blogPosts,
  clients,
  comments,
  contactMessages,
  invoices,
  postReviews,
  quotes,
  reservations,
  serviceReviews,
  services,
} from '@/db/schema';

type Database = typeof defaultDb;

type AccountUser = {
  id: string;
  email: string;
  name: string | null;
};

/**
 * Lectures de la zone compte. Les filtres par e-mail sont insensibles à la
 * casse côté base : le CRM peut contenir plusieurs fiches pour une même
 * adresse, on prend donc la plus récente.
 */
export function createAccountLoaders(database: Database = defaultDb) {
  return {
    async overview(user: AccountUser) {
      const [byId] = await database
        .select()
        .from(clients)
        .where(eq(clients.userId, user.id))
        .orderBy(desc(clients.createdAt))
        .limit(1);
      const [byEmail] = byId
        ? []
        : await database
            .select()
            .from(clients)
            .where(eq(sql`lower(${clients.email})`, sql`lower(${user.email})`))
            .orderBy(desc(clients.createdAt))
            .limit(1);
      const client = byId ?? byEmail ?? null;

      const [
        invoiceRows,
        quoteRows,
        reservationRows,
        commentRows,
        postReviewRows,
        serviceReviewRows,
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
            eq(sql`lower(${comments.authorEmail})`, sql`lower(${user.email})`),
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
            id: serviceReviews.id,
            targetSlug: services.slug,
            rating: serviceReviews.rating,
            body: serviceReviews.body,
            moderationState: serviceReviews.moderationState,
            createdAt: serviceReviews.createdAt,
          })
          .from(serviceReviews)
          .innerJoin(services, eq(serviceReviews.serviceId, services.id))
          .where(eq(serviceReviews.authorId, user.id))
          .orderBy(desc(serviceReviews.createdAt)),
        database
          .select({
            id: contactMessages.id,
            name: contactMessages.name,
            message: contactMessages.message,
            isRead: contactMessages.isRead,
            createdAt: contactMessages.createdAt,
          })
          .from(contactMessages)
          .where(eq(sql`lower(${contactMessages.email})`, sql`lower(${user.email})`))
          .orderBy(desc(contactMessages.createdAt)),
      ]);

      return {
        client,
        invoices: invoiceRows.map((row) => ({
          id: row.id,
          invoiceNumber: row.invoiceNumber,
          status: row.status,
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
        reviews: [
          ...postReviewRows.map((row) => ({ ...row, targetType: 'post' as const })),
          ...serviceReviewRows.map((row) => ({ ...row, targetType: 'service' as const })),
        ]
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
