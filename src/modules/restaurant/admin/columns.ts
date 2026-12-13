import type { AdminTableDescriptor } from '@/core/admin-table';
import { t, type Locale } from '@/core/i18n';
import type { restaurantLoaders } from '@/modules/restaurant/loaders';

type MenuResult = Awaited<ReturnType<typeof restaurantLoaders.listAdminMenus>>;
type Menu = MenuResult['items'][number];
type MenuCategory = MenuResult['categories'][number];
type MenuItem = MenuResult['menuItems'][number];
type Pricing = Awaited<ReturnType<typeof restaurantLoaders.listAdminPricingItems>>['items'][number];

export type MenuCategoryResult = Omit<MenuResult, 'items'> & {
  items: readonly MenuCategory[];
  menus: readonly Menu[];
};
export type MenuItemResult = Omit<MenuResult, 'items'> & { items: readonly MenuItem[] };

const nameOf = (
  translations: ReadonlyArray<{ locale: string; name: string }>,
  lang: Locale,
) => translations.find((item) => item.locale === lang)?.name || '—';

const editAndDelete = (lang: Locale) => [
  { kind: 'edit', label: t('common.edit', lang) },
  { kind: 'delete', label: t('common.delete', lang) },
];

/** Seules les URL d'image sûres alimentent la vignette de la liste. */
const imageCellUrl = (value: string | null | undefined) => {
  const url = String(value ?? '').trim();
  return url.startsWith('/') || url.startsWith('http://') || url.startsWith('https://') ? url : '';
};

export const menuTable: AdminTableDescriptor<Menu, MenuResult> = {
  columns: ({ lang }) => [
    { key: 'name', label: t('common.name', lang) },
    { key: 'slug', label: t('common.slug', lang) },
    { key: 'price', label: t('menuManager.form.globalPrice', lang) },
    { key: 'year', label: t('menuManager.form.year', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (menu, { lang }) => ({
    id: menu.id,
    name: nameOf(menu.translations, lang),
    slug: menu.slug,
    price: menu.price ? `${menu.price} €` : t('menuManager.aLaCarte', lang),
    year: menu.year ? String(menu.year) : '—',
    status: menu.isActive ? t('common.active', lang) : t('common.inactive', lang),
  }),
};

export const menuCategoryTable: AdminTableDescriptor<MenuCategory, MenuCategoryResult> = {
  columns: ({ lang }) => [
    { key: 'name', label: t('common.name', lang) },
    { key: 'menu', label: t('menuManager.title', lang) },
    { key: 'slug', label: t('common.slug', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (category, { lang, result }) => {
    const menus = new Map(result.menus.map((menu) => [menu.id, nameOf(menu.translations, lang)]));
    return {
      id: category.id,
      name: nameOf(category.translations, lang),
      menu: category.menuId ? menus.get(category.menuId) || '—' : '—',
      slug: category.slug,
      status: category.isActive ? t('common.active', lang) : t('common.inactive', lang),
    };
  },
};

export const menuItemTable: AdminTableDescriptor<MenuItem, MenuItemResult> = {
  columns: ({ lang }) => [
    { key: 'name', label: t('menuManager.form.itemName', lang) },
    { key: 'image', label: t('common.imageUrl', lang) },
    { key: 'category', label: t('menuManager.categoriesLabel', lang) },
    { key: 'price', label: t('menuManager.form.itemPrice', lang) },
    { key: 'flags', label: t('menuManager.form.isSignature', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (item, { lang, result }) => {
    const categories = new Map(result.items.map((category) => [category.id, nameOf(category.translations, lang)]));
    return {
      id: item.id,
      name: nameOf(item.translations, lang),
      image: imageCellUrl(item.imageUrl) || '—',
      category: item.categoryId ? categories.get(item.categoryId) || '—' : '—',
      price: `${item.price} €`,
      flags: [item.isSignature && '⭐', item.isVegetarian && '🌿', item.isVegan && '🌱', item.isGlutenFree && '🌾'].filter(Boolean).join(' ') || '—',
      status: item.isActive ? t('common.active', lang) : t('common.inactive', lang),
    };
  },
};

export const pricingTable: AdminTableDescriptor<Pricing> = {
  columns: ({ lang }) => [
    { key: 'name', label: t('common.name', lang) },
    { key: 'slug', label: t('common.slug', lang) },
    { key: 'price', label: t('common.price', lang) },
    { key: 'status', label: t('common.status', lang) },
  ],
  rowActions: ({ lang }) => editAndDelete(lang),
  formatRow: (item, { lang }) => ({
    id: item.id,
    name: item.translations.find((translation) => translation.locale === lang)?.name || '—',
    slug: item.slug,
    price: item.price ? `${item.price} €` : '—',
    status: item.isActive ? t('common.active', lang) : t('common.inactive', lang),
  }),
};
