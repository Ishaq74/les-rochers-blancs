import type { AdminTableDescriptor } from '@/core/admin-table';
import { t, type Locale } from '@/core/i18n';
import { CORE_THEME_FIELDS } from '@/modules/settings/loaders';
import type { settingsLoaders } from '@/modules/settings/loaders';

type Setting = Awaited<ReturnType<typeof settingsLoaders.listAdminSettings>>['items'][number];
type ThemeSetting = Awaited<ReturnType<typeof settingsLoaders.listAdminThemeSettings>>['items'][number];

export type SettingsTableResult = Awaited<ReturnType<typeof settingsLoaders.listAdminSettings>> & {
  categories: readonly string[];
};

const knownTypes = ['text', 'email', 'url', 'textarea', 'boolean', 'number'];

// Clés littérales : le contrôle i18n peut ainsi vérifier chaque catégorie,
// contrairement à une clé construite par interpolation.
const categoryLabels: Record<string, (lang: Locale) => string> = {
  general: (lang) => t('settings.categories.general', lang),
  contact: (lang) => t('settings.categories.contact', lang),
  social: (lang) => t('settings.categories.social', lang),
  seo: (lang) => t('settings.categories.seo', lang),
  legal: (lang) => t('settings.categories.legal', lang),
};

const categoryLabel = (value: string, lang: Locale) => categoryLabels[value]?.(lang) ?? value;

const editAndDelete = (lang: Locale) => [
  { kind: 'edit', label: t('common.edit', lang) },
  { kind: 'delete', label: t('common.delete', lang) },
];

export const settingsTable: AdminTableDescriptor<Setting, SettingsTableResult> = {
  columns: ({ lang }) => [
    { key: 'key', label: t('settings.form.key', lang) },
    { key: 'value', label: t('settings.form.value', lang) },
    { key: 'type', label: t('common.type', lang) },
    { key: 'category', label: t('settings.form.category', lang) },
  ],
  filters: ({ lang, result }) => [{
    param: 'category',
    label: t('settings.form.category', lang),
    options: [
      { value: '', label: t('common.all', lang) },
      ...result.categories.map((value) => ({ value, label: categoryLabel(value, lang) })),
    ],
  }],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (item, { lang }) => ({
    id: item.settingKey,
    key: item.settingKey,
    value: item.settingValue.length > 60 ? `${item.settingValue.slice(0, 60)}…` : item.settingValue,
    type: knownTypes.includes(item.settingType) ? t(`settings.types.${item.settingType}`, lang) : item.settingType,
    category: categoryLabel(item.category, lang),
  }),
};

const themeTypeLabel = (value: string, lang: Locale) => {
  if (value === 'color') return t('theme.types.color', lang);
  if (value === 'text') return t('theme.types.text', lang);
  if (value === 'number') return t('theme.types.number', lang);
  if (value === 'font') return t('theme.types.font', lang);
  return value;
};

export const themeTable: AdminTableDescriptor<ThemeSetting> = {
  columns: ({ lang }) => [
    { key: 'key', label: t('settings.form.key', lang) },
    { key: 'value', label: t('settings.form.value', lang) },
    { key: 'type', label: t('common.type', lang) },
    { key: 'category', label: t('settings.form.category', lang) },
  ],
  filters: ({ lang, result }) => [{
    param: 'category',
    label: t('settings.form.category', lang),
    options: [
      { value: '', label: t('common.all', lang) },
      ...[...new Set([
        ...CORE_THEME_FIELDS.map((field) => field.category),
        ...result.items.map((item) => item.category),
      ])].sort().map((value) => ({ value, label: value })),
    ],
  }],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (item, { lang }) => ({
    id: item.settingKey,
    key: item.settingKey,
    value: item.settingValue.length > 60 ? `${item.settingValue.slice(0, 60)}…` : item.settingValue,
    type: themeTypeLabel(item.settingType, lang),
    category: item.category,
  }),
};
