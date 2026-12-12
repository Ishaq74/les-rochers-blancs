import { eq } from 'drizzle-orm';
import { db } from '@/db';

/**
 * Shared upsert for a parent row and its locale translation rows.
 *
 * One implementation is used by every translated admin action (rooms, room
 * extras, openings, partners-adjacent pricing, menus, categories and items):
 * update-or-insert the parent, replace all translations on update, and insert
 * the supplied translations only when the list is non-empty.
 */
export interface TranslatedUpsertInput<TData extends object, TTranslation extends object> {
  /** Existing parent id; when omitted a new row is inserted. */
  id?: string;
  /** Parent pgTable (must expose an `id` column). */
  table: any;
  /** Translation pgTable whose rows point back to the parent. */
  translationsTable: any;
  /** Column name on the translation table holding the parent id. */
  foreignKey: string;
  /** Parent columns, without `id` and without the translations array. */
  data: TData;
  /** Translation rows, without the parent id column. */
  translations: TTranslation[];
  /** Called inside the transaction with the final parent id, after translations are written. */
  onSaved?: (id: string) => void;
}

export async function translatedUpsert<TData extends object, TTranslation extends object>({
  id,
  table,
  translationsTable,
  foreignKey,
  data,
  translations,
  onSaved,
}: TranslatedUpsertInput<TData, TTranslation>): Promise<{ id: string }> {
  return db.transaction(async (tx) => {
    let entityId: string;

    if (id) {
      await tx.update(table).set({ ...data, updatedAt: new Date() }).where(eq(table.id, id));
      entityId = id;
      await tx.delete(translationsTable).where(eq(translationsTable[foreignKey], id));
    } else {
      const [row] = await tx.insert(table).values(data).returning({ id: table.id });
      entityId = row.id;
    }

    if (translations.length > 0) {
      await tx.insert(translationsTable).values(
        translations.map((t) => ({ ...t, [foreignKey]: entityId })),
      );
    }

    onSaved?.(entityId);
    return { id: entityId };
  });
}
