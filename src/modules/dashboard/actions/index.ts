import { defineAction } from 'astro:actions';
import { count, eq } from 'drizzle-orm';
import { db } from '@/db';
import * as schema from '@/db/schema';
import { adminGuard } from '@/core/action-contract';
import { blogLoaders } from '@/modules/blog/loaders';

export const dashboardActions = {
  getDashboardStats: defineAction({
    handler: async (_input, ctx) => {
      adminGuard(ctx);
      const [clientsCount] = await db.select({ value: count() }).from(schema.clients);
      const [reservationsCount] = await db.select({ value: count() }).from(schema.reservations).where(eq(schema.reservations.status, 'pending'));
      const [postsCount] = await db.select({ value: count() }).from(schema.blogPosts).where(eq(schema.blogPosts.isPublished, true));
      const [messagesCount] = await db.select({ value: count() }).from(schema.contactMessages).where(eq(schema.contactMessages.isRead, false));
      const pendingCommentsCount = { value: await blogLoaders.pendingCommentCount() };
      return {
        clients: clientsCount.value,
        pendingReservations: reservationsCount.value,
        publishedPosts: postsCount.value,
        unreadMessages: messagesCount.value,
        pendingComments: pendingCommentsCount.value,
      };
    },
  }),
};
