import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ADMIN_NAV_ITEMS, ADMIN_NAV_LABEL_KEYS } from '@/core/registry';
import { LOCALES, t } from '@/core/i18n';

const layout = readFileSync('src/layouts/AdminLayout.astro', 'utf8');

describe('admin navigation', () => {
  it('defines an SVG icon for every navigation entry', () => {
    for (const item of ADMIN_NAV_ITEMS.filter((item) => item.icon)) {
      expect(layout, item.key).toContain(`'${item.icon}':`);
    }
    expect(layout).toContain("'tag':");
    expect(layout).toContain("'star':");
  });

  it('localizes every section heading', () => {
    const dividers = ADMIN_NAV_ITEMS.filter((item) => item.type === 'divider');
    for (const lang of LOCALES) {
      for (const divider of dividers) {
        const key = ADMIN_NAV_LABEL_KEYS[divider.key];
        expect(t(key, lang)).not.toBe(key);
      }
    }
  });

  it('keeps blog and finance entries inside their own sections', () => {
    const keys = ADMIN_NAV_ITEMS.map((item) => item.key);
    expect(keys.indexOf('divider-blog')).toBeLessThan(keys.indexOf('blog'));
    expect(keys.indexOf('blog')).toBeLessThan(keys.indexOf('blog-categories'));
    expect(keys.indexOf('reviews')).toBeLessThan(keys.indexOf('divider-business'));
    expect(keys.indexOf('divider-finance')).toBeLessThan(keys.indexOf('quotes'));
    expect(keys.indexOf('quotes')).toBeLessThan(keys.indexOf('invoices'));
  });
});
