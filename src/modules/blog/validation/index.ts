import { z } from 'astro/zod';
import { localeField, uuidField } from '@/core/action-contract';
import { REACTION_TYPES } from '@/core/engagement';

export const postTranslationInput = z.object({
  locale: localeField,
  title: z.string().min(1),
  excerpt: z.string().optional(),
  content: z.string().optional(),
  metaTitle: z.string().optional(),
  metaDescription: z.string().optional(),
});

export const savePostInput = z.object({
  id: uuidField.optional(),
  slug: z.string().min(1),
  imageUrl: z.string().optional(),
  isPublished: z.boolean().default(false),
  publishedAt: z.string().optional(),
  categoryIds: z.array(uuidField).optional().default([]),
  translations: z.array(postTranslationInput),
});

export const categoryTranslationInput = z.object({
  locale: localeField,
  name: z.string().min(1),
  description: z.string().optional(),
});

export const submitCommentInput = z.object({
  postId: uuidField,
  content: z.string().min(10).max(2000),
  _honey: z.string().max(0).nullish().transform((value) => value ?? ''),
});

export const editCommentInput = z.object({
  id: uuidField,
  content: z.string().min(10).max(2000),
});

export const toggleBlogReactionInput = z.object({
  postId: uuidField,
  reactionType: z.enum(REACTION_TYPES),
});

export const saveCategoryInput = z.object({
  id: uuidField.optional(),
  slug: z.string().min(1),
  imageUrl: z.string().optional(),
  isActive: z.boolean().default(true),
  sortOrder: z.number().int().default(0),
  translations: z.array(categoryTranslationInput),
});
