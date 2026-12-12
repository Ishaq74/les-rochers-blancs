import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { slugify } from '@/core/slug';

const root = process.cwd();

describe('slugify', () => {
  it('dérive un slug lisible d’un titre accentué', () => {
    expect(slugify('À propos, Contact !')).toBe('a-propos-contact');
    expect(slugify('  Menu  d’été  2026  ')).toBe('menu-d-ete-2026');
  });

  it('conserve les titres non latins au lieu de les vider', () => {
    expect(slugify('مطعم البحر')).toBe('مطعم-البحر');
    expect(slugify('餐厅 菜单')).toBe('餐厅-菜单');
  });

  it('utilise un fallback quand le titre ne contient rien de utilisable', () => {
    expect(slugify('!!!')).toBe('element');
    expect(slugify('', 'page')).toBe('page');
  });
});

describe('auto-slug des formulaires admin', () => {
  const forms = [
    'src/pages/admin/blog.astro',
    'src/modules/blog/components/admin/BlogCategoryAdminPanel.astro',
    'src/pages/admin/services.astro',
    'src/pages/admin/rooms.astro',
    'src/pages/admin/menus.astro',
    'src/pages/admin/partners.astro',
    'src/pages/admin/cms/index.astro',
  ];

  it.each(forms)('%s branchle titre sur le slug', (relative) => {
    const source = fs.readFileSync(path.join(root, relative), 'utf8');
    expect(source).toContain('data-slug-form');
    expect(source).toContain('data-slug-source');
    expect(source).toContain('data-slug-target');
  });
});
