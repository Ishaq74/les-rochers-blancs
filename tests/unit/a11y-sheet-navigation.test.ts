import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { isLocale, switchLocaleHref } from '@/core/catalogue';
import { LOCALES, t } from '@/core/i18n';

const read = (file: string) => readFileSync(resolve(process.cwd(), file), 'utf8');
const sheet = read('src/components/starwind/sheet/SheetContent.astro');
const navbar = read('src/components/layout/Navbar.astro');

describe('sheet close labels', () => {
  it('uses translated accessible labels in all four locales', () => {
    for (const locale of LOCALES) {
      expect(t('a11y.closeDialog', locale)).toBeTruthy();
      expect(t('a11y.close', locale)).toBeTruthy();
    }
    expect(sheet).toContain('t("a11y.closeDialog", currentLocale)');
    expect(sheet).toContain('t("a11y.close", currentLocale)');
    expect(sheet).toContain('aria-label={closeDialogLabel}');
    expect(sheet).toContain('<span class="sr-only">{closeLabel}</span>');
    expect(sheet).not.toContain('aria-label="Close dialog"');
    expect(navbar).toContain('<SheetContent side="right" locale={lang}>');
  });
});

describe('locale navigation', () => {
  it('preserves the current page, query string and hash when switching locale', () => {
    expect(
      switchLocaleHref(new URL('https://example.test/fr/blog/semnoz?page=2#comments'), 'en'),
    ).toBe('/en/blog/semnoz?page=2#comments');
    expect(switchLocaleHref(new URL('https://example.test/ar/legal'), 'zh')).toBe('/zh/legal');
    expect(switchLocaleHref(new URL('https://example.test/fr/'), 'ar')).toBe('/ar/');
    expect(navbar).toContain('href={switchLocaleHref(Astro.url, l.code)}');
    expect(navbar).not.toContain('href={`/${l.code}/`}');
  });

  it('only recognizes the four supported locales', () => {
    for (const locale of LOCALES) expect(isLocale(locale)).toBe(true);
    expect(isLocale('xx')).toBe(false);
    expect(isLocale('fr-FR')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
