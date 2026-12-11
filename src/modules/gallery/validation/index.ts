import { z } from 'astro/zod';
import { uuidField } from '@/core/action-contract';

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
});
