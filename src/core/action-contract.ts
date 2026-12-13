import { ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { LOCALES } from '@/core/i18n';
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

export const dateField = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD');
export const datetimeField = z.string().regex(
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+\-]\d{2}:\d{2})$/,
  'Must be ISO 8601 datetime',
);
export const emailField = z.string().trim().check(z.email({ message: 'Invalid email' }));

export { escapeLikePattern, paginate };
