import { defineAction, ActionError } from 'astro:actions';
import { z } from 'astro/zod';
import { and, asc, count, desc, eq, ilike, type SQL } from 'drizzle-orm';
import { db } from '@/db';
import * as schema from '@/db/schema';
import {
  adminGuard, escapeLikePattern, paginate, paginationInput, uuidField,
} from '@/core/action-contract';
import { findStoredUploadAbsolutePath, getUploadPublicUrl, getUploadsRoot } from '@/core/uploads';

/** The single field name shared by the admin form and the upload action. */
export const UPLOAD_FILES_FIELD = 'files';

const ALLOWED_UPLOAD_TYPES = new Set([
  'image/jpeg', 'image/png', 'image/webp', 'image/gif', 'application/pdf',
]);
const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MEDIA_FOLDERS = ['general', 'rooms', 'restaurant', 'blog', 'partners'] as const;
const mediaFolderField = z.enum(ALLOWED_MEDIA_FOLDERS);

const FILE_EXTENSION_BY_MIME: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
  'application/pdf': 'pdf',
};

export interface UploadedMediaFile {
  /** Original filename as sent by the browser. */
  filename: string;
  id: string;
  fileUrl: string;
}

export interface RejectedMediaFile {
  filename: string;
  /** Human-readable reason, safe to display next to the filename. */
  reason: string;
}

export interface UploadMediaResult {
  uploaded: UploadedMediaFile[];
  rejected: RejectedMediaFile[];
}

/** Validates one file using the media domain rules. Returns null when valid. */
export function validateUploadedFile(file: File): string | null {
  if (!ALLOWED_UPLOAD_TYPES.has(file.type)) {
    return `File type "${file.type}" is not allowed. Allowed: ${[...ALLOWED_UPLOAD_TYPES].join(', ')}`;
  }
  if (file.size > MAX_UPLOAD_SIZE) {
    return `File exceeds maximum size of ${MAX_UPLOAD_SIZE / 1024 / 1024}MB`;
  }
  return null;
}

const uploadMediaInput = z.object({
  [UPLOAD_FILES_FIELD]: z.array(z.instanceof(File)).min(1, 'Select at least one file'),
  altText: z.string().optional(),
  folder: mediaFolderField.default('general'),
});

/** Stores one valid file through the existing media storage path (disk + media table). */
async function storeUploadedFile({
  file,
  folder,
  altText,
  uploadedBy,
}: {
  file: File;
  folder: z.infer<typeof mediaFolderField>;
  altText?: string;
  uploadedBy: string;
}): Promise<{ id: string; fileUrl: string }> {
  const buffer = Buffer.from(await file.arrayBuffer());
  const ext = FILE_EXTENSION_BY_MIME[file.type] ?? 'bin';
  const filename = `${crypto.randomUUID()}.${ext}`;
  const filePath = `${folder}/${filename}`;

  // Write file to disk
  const { mkdir, writeFile } = await import('node:fs/promises');
  const { join } = await import('node:path');
  const dir = join(getUploadsRoot(), folder);
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, filename), buffer);

  const [row] = await db.insert(schema.media).values({
    filename,
    originalFilename: file.name,
    filePath,
    fileUrl: getUploadPublicUrl(filePath),
    fileType: file.type,
    fileSize: file.size,
    altText: altText || null,
    folder,
    uploadedBy,
  }).returning({ id: schema.media.id, fileUrl: schema.media.fileUrl });

  return row;
}

async function getMediaReferences(fileUrl: string) {
  const references: string[] = [];
  const search = `%${escapeLikePattern(fileUrl)}%`;

  const [{ value: blogImages }] = await db.select({ value: count() }).from(schema.blogPosts).where(eq(schema.blogPosts.imageUrl, fileUrl));
  if (blogImages > 0) references.push('blog post cover image(s)');

  const [{ value: menuImages }] = await db.select({ value: count() }).from(schema.menuItems).where(eq(schema.menuItems.imageUrl, fileUrl));
  if (menuImages > 0) references.push('menu item image(s)');

  const [{ value: serviceImages }] = await db.select({ value: count() }).from(schema.services).where(eq(schema.services.imageUrl, fileUrl));
  if (serviceImages > 0) references.push('service image(s)');

  const [{ value: roomImages }] = await db.select({ value: count() }).from(schema.rooms).where(eq(schema.rooms.imageUrl, fileUrl));
  if (roomImages > 0) references.push('room image(s)');

  const [{ value: restaurantImages }] = await db.select({ value: count() }).from(schema.restaurantMenus).where(eq(schema.restaurantMenus.imageUrl, fileUrl));
  if (restaurantImages > 0) references.push('restaurant menu image(s)');

  const [{ value: galleryImages }] = await db.select({ value: count() }).from(schema.galleryImages).where(eq(schema.galleryImages.imageUrl, fileUrl));
  if (galleryImages > 0) references.push('gallery image(s)');

  const [{ value: blogContent }] = await db.select({ value: count() }).from(schema.blogPostTranslations).where(ilike(schema.blogPostTranslations.content, search));
  if (blogContent > 0) references.push('blog post content');

  const [{ value: cmsContentCount }] = await db.select({ value: count() }).from(schema.cmsContent).where(ilike(schema.cmsContent.content, search));
  if (cmsContentCount > 0) references.push('CMS content');

  const [{ value: menuTranslationCount }] = await db.select({ value: count() }).from(schema.menuItemTranslations).where(ilike(schema.menuItemTranslations.description, search));
  if (menuTranslationCount > 0) references.push('menu item descriptions');

  const [{ value: restaurantTranslationCount }] = await db.select({ value: count() }).from(schema.restaurantMenuTranslations).where(ilike(schema.restaurantMenuTranslations.description, search));
  if (restaurantTranslationCount > 0) references.push('restaurant menu descriptions');

  const [{ value: serviceTranslationCount }] = await db.select({ value: count() }).from(schema.serviceTranslations).where(ilike(schema.serviceTranslations.description, search));
  if (serviceTranslationCount > 0) references.push('service descriptions');

  const [{ value: roomTranslationCount }] = await db.select({ value: count() }).from(schema.roomTranslations).where(ilike(schema.roomTranslations.description, search));
  if (roomTranslationCount > 0) references.push('room descriptions');

  return references;
}

export const mediaActions = {
  listMedia: defineAction({
    input: z.object({
      ...paginationInput,
      folder: mediaFolderField.optional(),
      search: z.string().optional(),
      sort: z.enum(['createdAt_desc', 'createdAt_asc', 'originalFilename_asc', 'originalFilename_desc', 'fileSize_desc', 'fileSize_asc']).default('createdAt_desc')
    }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const { offset, limit } = paginate(input.page, input.limit);

      // Build where conditions
      const conditions = [];
      if (input.folder) conditions.push(eq(schema.media.folder, input.folder));
      if (input.search) conditions.push(ilike(schema.media.originalFilename, `%${input.search}%`));
      const where = conditions.length > 0 ? and(...conditions) : undefined;

      // Build order by
      let orderBy: SQL;
      switch (input.sort) {
        case 'createdAt_asc': orderBy = asc(schema.media.createdAt); break;
        case 'originalFilename_asc': orderBy = asc(schema.media.originalFilename); break;
        case 'originalFilename_desc': orderBy = desc(schema.media.originalFilename); break;
        case 'fileSize_asc': orderBy = asc(schema.media.fileSize); break;
        case 'fileSize_desc': orderBy = desc(schema.media.fileSize); break;
        default: orderBy = desc(schema.media.createdAt);
      }

      const rows = await db.select({
        id: schema.media.id,
        filename: schema.media.filename,
        originalFilename: schema.media.originalFilename,
        fileUrl: schema.media.fileUrl,
        fileType: schema.media.fileType,
        fileSize: schema.media.fileSize,
        altText: schema.media.altText,
        folder: schema.media.folder,
        createdAt: schema.media.createdAt,
      }).from(schema.media)
        .where(where)
        .orderBy(orderBy)
        .limit(limit)
        .offset(offset);

      const [total] = where
        ? await db.select({ value: count() }).from(schema.media).where(where)
        : await db.select({ value: count() }).from(schema.media);

      return { items: rows, total: total.value, page: input.page, totalPages: Math.ceil(total.value / input.limit) };
    },
  }),

  uploadMedia: defineAction({
    accept: 'form',
    input: uploadMediaInput,
    handler: async (input, ctx): Promise<UploadMediaResult> => {
      adminGuard(ctx);
      const { altText, folder } = input;
      const uploaded: UploadedMediaFile[] = [];
      const rejected: RejectedMediaFile[] = [];

      // Each file stands on its own: an invalid file must not block the rest.
      for (const file of input[UPLOAD_FILES_FIELD]) {
        const reason = validateUploadedFile(file);
        if (reason) {
          rejected.push({ filename: file.name, reason });
          continue;
        }

        try {
          const row = await storeUploadedFile({
            file,
            folder,
            altText,
            uploadedBy: ctx.locals.user!.id,
          });
          uploaded.push({ filename: file.name, ...row });
        } catch (error) {
          rejected.push({
            filename: file.name,
            reason: error instanceof Error ? error.message : 'File could not be stored',
          });
        }
      }

      return { uploaded, rejected };
    },
  }),

  deleteMedia: defineAction({
    input: z.object({ id: uuidField }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const [item] = await db.select().from(schema.media).where(eq(schema.media.id, input.id));
      if (item) {
        const references = await getMediaReferences(item.fileUrl);
        if (references.length > 0) {
          throw new ActionError({
            code: 'BAD_REQUEST',
            message: `Impossible de supprimer cette image : elle est encore utilisée dans ${references.join(', ')}.`,
          });
        }

        await db.delete(schema.media).where(eq(schema.media.id, input.id));
        const { unlink } = await import('node:fs/promises');
        try {
          const filePath = await findStoredUploadAbsolutePath(item.filePath);
          if (filePath) {
            await unlink(filePath);
          }
        } catch (err) {
          console.warn(`[deleteMedia] Failed to remove file ${item.filePath}:`, err);
        }
      }
      return { success: true };
    },
  }),

  updateMedia: defineAction({
    input: z.object({ id: uuidField, altText: z.string().optional().nullable() }),
    handler: async (input, ctx) => {
      adminGuard(ctx);
      const [row] = await db.update(schema.media).set({
        altText: input.altText ?? null,
        updatedAt: new Date(),
      }).where(eq(schema.media.id, input.id)).returning();
      return row;
    },
  }),
};
