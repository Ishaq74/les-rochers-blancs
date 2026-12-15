import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import menus from '@/database/data/09-restaurant-menus.data';
import menuTranslations from '@/database/data/09b-restaurant-menu-translations.data';
import categories from '@/database/data/0a-menu-categories.data';
import categoryTranslations from '@/database/data/0b-menu-category-translations.data';
import items from '@/database/data/0c-menu-items.data';
import itemTranslations from '@/database/data/0d-menu-item-translations.data';
import { seedManifest } from '@/database/data/manifest';

const DU_JOUR_ID = '98000000-0000-4000-8000-000000000001';
const SAVOYARD_ID = '98000000-0000-4000-8000-000000000002';
const LOCALES = ['fr', 'en', 'ar', 'zh'];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const categoriesFor = (menuId: string) => categories.filter((row) => row.menuId === menuId);
const itemsFor = (menuId: string) => {
  const ids = new Set(categoriesFor(menuId).map((row) => row.id));
  return items.filter((row) => ids.has(row.categoryId));
};
const localesFor = (rows: { locale: string }[]) => [...new Set(rows.map((row) => row.locale))].sort();

function isActive(menu: (typeof menus)[number], now: Date): boolean | null {
  if (!menu.startDate) return null;
  const start = new Date(`${menu.startDate}T00:00:00Z`);
  const end = menu.endDate ? new Date(`${menu.endDate}T23:59:59Z`) : start;
  return now >= start && now <= end;
}

describe('Données seed du menu actif (Menu Savoyard)', () => {
  it('garde le manifest et les fichiers numérotés existants', () => {
    for (const dataFile of [
      '0a-menu-categories.data.ts',
      '0b-menu-category-translations.data.ts',
      '0c-menu-items.data.ts',
      '0d-menu-item-translations.data.ts',
    ]) {
      expect(seedManifest.filter((entry) => entry.dataFile === dataFile)).toHaveLength(1);
    }
  });

  it('laisse le Menu du Jour intact (3 rubriques, 10 plats)', () => {
    expect(categoriesFor(DU_JOUR_ID).map((row) => row.slug)).toEqual(['entrees', 'plats', 'desserts']);
    expect(itemsFor(DU_JOUR_ID)).toHaveLength(10);
    expect(itemsFor(DU_JOUR_ID).map((row) => row.id)).toEqual(
      Array.from({ length: 10 }, (_, index) =>
        `9a000000-0000-4000-8000-${(index + 1).toString(16).padStart(12, '0')}`,
      ),
    );
  });

  it('donne au Menu Savoyard des rubriques et des plats réels', () => {
    const menu = menus.find((row) => row.id === SAVOYARD_ID);
    expect(menu?.isActive).toBe(true);

    const savoyardCategories = categoriesFor(SAVOYARD_ID);
    expect(savoyardCategories).toHaveLength(3);
    expect(savoyardCategories.map((row) => row.slug)).toEqual([
      'savoyard-entrees', 'savoyard-plats', 'savoyard-desserts',
    ]);

    const savoyardItems = itemsFor(SAVOYARD_ID);
    expect(savoyardItems.length).toBeGreaterThanOrEqual(6);
    expect(savoyardItems.length).toBeLessThanOrEqual(8);
    for (const item of savoyardItems) {
      expect(item.isActive).toBe(true);
      expect(Number(item.price)).toBeGreaterThan(0);
      expect(UUID.test(item.id)).toBe(true);
    }
    expect(savoyardItems.map((row) => row.slug)).toContain('fondue-savoyard-menu');
    expect(savoyardItems.map((row) => row.slug)).toContain('raclette-savoie');
    expect(savoyardItems.map((row) => row.slug)).toContain('tartiflette-reblochon');
    expect(savoyardItems.map((row) => row.slug)).toContain('diots-vin-blanc');
  });

  it('fournit les quatre langues pour chaque nouvelle rubrique et chaque nouveau plat', () => {
    const categoryIds = categoriesFor(SAVOYARD_ID).map((row) => row.id);
    const itemIds = itemsFor(SAVOYARD_ID).map((row) => row.id);
    for (const ids of [categoryIds, itemIds]) {
      for (const id of ids) {
        const rows = categoryTranslations.filter((row) => row.categoryId === id);
        const itemRows = itemTranslations.filter((row) => row.itemId === id);
        const translations = rows.length > 0 ? rows : itemRows;
        expect(translations, id).toHaveLength(4);
        expect(localesFor(translations)).toEqual([...LOCALES].sort());
        for (const row of itemRows) {
          expect(row.name.length, `${id}/${row.locale} name`).toBeGreaterThan(2);
          expect(row.description.length, `${id}/${row.locale} description`).toBeGreaterThan(2);
        }
      }
    }
    expect(localesFor(menuTranslations.filter((row) => row.menuId === SAVOYARD_ID)))
      .toEqual([...LOCALES].sort());
  });

  it('utilise des identifiants déterministes et uniques', () => {
    for (const rows of [categories, categoryTranslations, items, itemTranslations]) {
      expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
      for (const row of rows) expect(UUID.test(row.id)).toBe(true);
    }
    expect(new Set(categories.map((row) => row.slug)).size).toBe(categories.length);
  });

  it('ouvre l’onglet par défaut sur le Menu Savoyard actif', () => {
    const savoyard = menus.find((row) => row.id === SAVOYARD_ID)!;
    const now = new Date(
      (new Date(`${savoyard.startDate}T00:00:00Z`).getTime()
        + new Date(`${savoyard.endDate}T23:59:59Z`).getTime()) / 2,
    );
    expect(isActive(savoyard, now)).toBe(true);

    const activeWithContent = menus.filter(
      (menu) => menu.isActive && isActive(menu, now) === true && itemsFor(menu.id).length > 0,
    );
    expect(activeWithContent.map((menu) => menu.id)).toEqual([SAVOYARD_ID]);

    const component = readFileSync(
      resolve(process.cwd(), 'src/modules/restaurant/components/sections/MenuSection.astro'),
      'utf8',
    );
    expect(component).toMatch(/const defaultMenuId =\s*activeWithContent\.find/);
  });
});
