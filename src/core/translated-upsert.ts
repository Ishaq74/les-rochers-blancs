import { eq, type Column, type ColumnBaseConfig, type ColumnDataType } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import { db } from '@/db';

/**
 * Shared upsert for a parent row and its locale translation rows.
 *
 * One implementation is used by every translated admin action (rooms, room
 * extras, openings, partners-adjacent pricing, menus, categories and items):
 * update-or-insert the parent, replace all translations on update, and insert
 * the supplied translations only when the list is non-empty.
 */
type StringIdColumn = PgColumn<ColumnBaseConfig<ColumnDataType, string> & { data: string }>;

export type TranslatedParentTable = PgTable & { readonly id: StringIdColumn };
export type TranslatedTranslationsTable = PgTable;

export interface TranslatedUpsertInput<TData extends object, TTranslation extends object> {
  /** Existing parent id; when omitted a new row is inserted. */
  id?: string;
  /** Parent pgTable (exposes an `id` column). */
  table: TranslatedParentTable;
  /** Translation pgTable whose rows point back to the parent. */
  translationsTable: TranslatedTranslationsTable;
  /** Column name on the translation table holding the parent id. */
  foreignKey: string;
  /** Parent columns, without `id` and without the translations array. */
  data: TData;
  /** Translation rows, without the parent id column. */
  translations: TTranslation[];
}

export async function translatedUpsert<TData extends object, TTranslation extends object>({
  id,
  table,
  translationsTable,
  foreignKey,
  data,
  translations,
}: TranslatedUpsertInput<TData, TTranslation>): Promise<{ id: string }> {
  return db.transaction(async (tx) => {
    let entityId: string;

    if (id) {
      await tx.update(table).set({ ...data, updatedAt: new Date() }).where(eq(table.id, id));
      entityId = id;
      const foreignKeyColumn = (translationsTable as unknown as Record<string, Column>)[foreignKey];
      await tx.delete(translationsTable).where(eq(foreignKeyColumn, id));
    } else {
      const [row] = await tx.insert(table).values(data).returning({ id: table.id });
      entityId = row.id;
    }

    if (translations.length > 0) {
      await tx.insert(translationsTable).values(
        translations.map((t) => ({ ...t, [foreignKey]: entityId })),
      );
    }

    return { id: entityId };
  });
}
