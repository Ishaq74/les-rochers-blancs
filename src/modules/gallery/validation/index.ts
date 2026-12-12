import { z } from 'astro/zod';
import { localeField, uuidField } from '@/core/action-contract';

export const galleryImageTranslationInput = z.object({
  locale: localeField,
  altText: z.string().optional(),
  caption: z.string().optional(),
});

export const listGalleryInput = z.object({
  sectionKey: z.string().min(1),
  entityId: uuidField.optional(),
});

export const saveGalleryImageInput = z.object({
  id: uuidField.optional(),
  sectionKey: z.string().min(1),
  entityId: uuidField.optional(),
  imageUrl: z.string().min(1),
  altText: z.string().optional(),
  caption: z.string().optional(),
  sortOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  translations: z.array(galleryImageTranslationInput).optional().default([]),
});
