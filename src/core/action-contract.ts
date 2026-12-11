import { ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { LOCALES } from '@/lib/i18n';
import { escapeLikePattern, paginate } from '@/core/localized-read';

export function adminGuard(ctx: { locals: App.Locals }) {
  if (!ctx.locals.user || ctx.locals.user.role !== 'admin') {
    throw new ActionError({ code: 'UNAUTHORIZED', message: 'Admin access required' });
  }
}

export const paginationInput = {
  page: z.number().int().positive().default(1),
  limit: z.number().int().min(1).max(100).default(20),
};

export const localeField = z.enum(LOCALES);

export const uuidField = z.string().regex(
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
  'Invalid UUID',
);

export { escapeLikePattern, paginate };
