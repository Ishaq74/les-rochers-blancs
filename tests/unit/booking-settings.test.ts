import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(
  resolve(process.cwd(), 'src/modules/booking/components/admin/BookingSettingsPanel.astro'),
  'utf8',
);

type ScriptBlock = { attrs: string; body: string };
const scripts = (): ScriptBlock[] =>
  [...source.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].map((match) => ({
    attrs: match[1] ?? '',
    body: match[2] ?? '',
  }));
const inlineScripts = () => scripts().filter(({ attrs }) => /define:vars|is:inline/.test(attrs));
const bundledScripts = () => scripts().filter(({ attrs }) => !/define:vars|is:inline/.test(attrs));

describe('panneau de réglages de réservation : script client', () => {
  it('ne place aucun import dans un script is:inline define:vars', () => {
    // Le script inline est un <script> classique : le navigateur lève
    // « Cannot use import statement outside a module » et le panneau meurt.
    expect(source).not.toMatch(/<script[^>]*\bdefine:vars\b/);
    for (const { body } of inlineScripts()) {
      expect(body).not.toMatch(/\bimport\b/);
      expect(body).not.toMatch(/\bexport\b/);
    }
  });

  it('charge astro:actions depuis un script bundlé par Astro', () => {
    const modules = bundledScripts();
    expect(modules).toHaveLength(1);
    expect(modules[0].attrs.trim()).toBe('');
    expect(modules[0].body).toContain("import { actions } from 'astro:actions'");
    expect(source).toContain('data-booking-settings-panel');
    expect(source).toContain(
      "data-config={JSON.stringify({ locales: LOCALES.filter((locale) => locale !== 'fr') })}",
    );
  });

  it('câble encore le bouton Enregistrer du panneau', () => {
    const body = bundledScripts()[0].body;
    expect(body).toContain("JSON.parse(panel.dataset.config ?? '{}')");
    expect(body).toContain("'[data-booking-settings-panel]'");
    expect(body).toContain("'#booking-config-form'");
    expect(body).toContain("form.addEventListener('submit'");
    expect(body).toContain('`url_${locale}`');
    expect(body).toContain('[name=section]:checked');
    expect(body).toContain('bookingActions.saveBookingConfig(');
    // Le formulaire reste rendu côté serveur avec ses valeurs.
    expect(source).toContain('id="booking-config-form"');
    expect(source).toContain('name={`url_${locale}`}');
  });
});
