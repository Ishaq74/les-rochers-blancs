import { and, asc, count, eq, ilike, or } from 'drizzle-orm';
import { db as defaultDb } from '@/db';
import { escapeLikePattern, paginate } from '@/core/localized-read';
import { siteSettings, themeSettings } from '@/modules/content/schema';

type Database = typeof defaultDb;

/** Les variables de thème qui doivent toujours pouvoir être éditées. */
export const CORE_THEME_FIELDS = [
  { key: 'primary', type: 'color', category: 'couleurs' },
  { key: 'primary-foreground', type: 'color', category: 'couleurs' },
  { key: 'accent', type: 'color', category: 'couleurs' },
  { key: 'accent-foreground', type: 'color', category: 'couleurs' },
  { key: 'background', type: 'color', category: 'couleurs' },
  { key: 'foreground', type: 'color', category: 'couleurs' },
  { key: 'card', type: 'color', category: 'couleurs' },
  { key: 'muted', type: 'color', category: 'couleurs' },
  { key: 'muted-foreground', type: 'color', category: 'couleurs' },
  { key: 'border', type: 'color', category: 'couleurs' },
  { key: 'gold', type: 'color', category: 'marque' },
  { key: 'forest', type: 'color', category: 'marque' },
  { key: 'wood', type: 'color', category: 'marque' },
  { key: 'cream', type: 'color', category: 'marque' },
  { key: 'radius', type: 'text', category: 'forme' },
  { key: 'shadow-soft', type: 'text', category: 'effets' },
  { key: 'shadow-medium', type: 'text', category: 'effets' },
] as const;

export interface AdminSettingOptions {
  page?: number;
  search?: string;
  category?: string;
  limit?: number;
}

type TextColumn = Parameters<typeof ilike>[0];

function settingCondition(
  columns: { settingKey: TextColumn; settingValue: TextColumn; category: TextColumn },
  options: AdminSettingOptions,
) {
  const query = escapeLikePattern(options.search?.trim() ?? '');
  return [
    query ? or(
      ilike(columns.settingKey, `%${query}%`),
      ilike(columns.settingValue, `%${query}%`),
    ) : undefined,
    options.category ? eq(columns.category as never, options.category) : undefined,
  ].filter((condition): condition is NonNullable<typeof condition> => Boolean(condition));
}

function paginated<T>(items: T[], total: number, page: number, limit: number) {
  return {
    items,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

export function createSettingsLoaders(database: Database = defaultDb) {
  return {
    /** Catégories présentes, pour le filtre porté par l'URL. */
    async listAdminSettingCategories() {
      const rows = await database
        .selectDistinct({ category: siteSettings.category })
        .from(siteSettings)
        .orderBy(asc(siteSettings.category));
      return rows.map((row) => row.category);
    },

    /** Liste d'administration des paramètres du site. */
    async listAdminSettings(options: AdminSettingOptions = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const conditions = settingCondition(siteSettings, options);
      const condition = conditions.length > 0 ? and(...conditions) : undefined;

      const items = await database
        .select()
        .from(siteSettings)
        .where(condition)
        .orderBy(asc(siteSettings.category), asc(siteSettings.settingKey))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(siteSettings).where(condition);
      return paginated(items, total.value, page, limit);
    },

    /**
     * Liste d'administration des variables de thème. Les variables essentielles
     * absentes de la base sont présentées avec leur valeur par défaut afin de
     * rester éditables, comme dans l'éditeur historique.
     */
    async listAdminThemeSettings(options: AdminSettingOptions = {}) {
      const page = options.page ?? 1;
      const limit = options.limit ?? 20;
      const { offset } = paginate(page, limit);
      const conditions = settingCondition(themeSettings, options);
      const condition = conditions.length > 0 ? and(...conditions) : undefined;

      const stored = await database
        .select()
        .from(themeSettings)
        .where(condition)
        .orderBy(asc(themeSettings.category), asc(themeSettings.settingKey))
        .limit(limit)
        .offset(offset);
      const [total] = await database.select({ value: count() }).from(themeSettings).where(condition);

      const query = options.search?.trim().toLowerCase() ?? '';
      const existing = new Set(stored.map((row) => row.settingKey));
      const missing = CORE_THEME_FIELDS
        .filter((field) => !existing.has(field.key))
        .filter((field) => !options.category || field.category === options.category)
        .filter((field) => !query
          || field.key.toLowerCase().includes(query)
          || field.category.toLowerCase().includes(query))
        .map((field) => ({
          settingKey: field.key,
          settingValue: field.type === 'color' ? '#000000' : '',
          settingType: field.type,
          category: field.category,
        }));
      const visibleMissing = page === 1 ? missing.slice(0, Math.max(0, limit - stored.length)) : [];

      return paginated(
        [...stored, ...visibleMissing],
        total.value + missing.length,
        page,
        limit,
      );
    },
  };
}

export const settingsLoaders = createSettingsLoaders();
