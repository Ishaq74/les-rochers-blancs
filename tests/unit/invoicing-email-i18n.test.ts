import { describe, expect, it } from 'vitest';
import { translations } from '@/core/catalogue';
import { LOCALES, t } from '@/core/i18n';

function leafKeys(value: unknown, prefix = ''): string[] {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return [prefix];
  return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
    leafKeys(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe('invoice email and document labels across locales', () => {
  for (const section of ['document', 'email'] as const) {
    it(`keeps invoices.${section} identical in all four catalogues`, () => {
      const reference = leafKeys((translations.fr as any).invoices[section]).sort();
      expect(reference.length).toBeGreaterThan(0);
      for (const locale of LOCALES) {
        const keys = leafKeys((translations[locale] as any).invoices[section]).sort();
        expect(keys).toEqual(reference);
        for (const key of keys) {
          const value = t(`invoices.${section}.${key}`, locale);
          expect(value.trim()).not.toBe('');
        }
      }
    });
  }

  it('localises the subject instead of falling back to French', () => {
    expect(t('invoices.email.subject', 'fr')).toBe('Votre facture {number}');
    expect(t('invoices.email.subject', 'en')).toBe('Your invoice {number}');
    expect(t('invoices.email.subject', 'ar')).toBe('فاتورتك {number}');
    expect(t('invoices.email.subject', 'zh')).toBe('您的发票 {number}');
  });
});
