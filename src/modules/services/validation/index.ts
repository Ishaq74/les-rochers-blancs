import { z } from 'astro/zod';
import { localeField, uuidField } from '@/core/action-contract';

export const serviceTranslationInput = z.object({
  locale: localeField,
  name: z.string().min(1),
  description: z.string().optional(),
  content: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

export const saveServiceInput = z.object({
  id: uuidField.optional(),
  slug: z.string().min(1),
  icon: z.string().optional(),
  imageUrl: z.string().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  translations: z.array(serviceTranslationInput),
});
