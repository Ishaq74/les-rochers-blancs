import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8');

const expectThreeDataViews = (source: string) => {
  expect(source).toContain("import DataView from '@/components/admin/DataView.astro';");
  expect(source).toContain('<DataView');
  expect(source).toContain('tableLabel=');
  expect(source).toContain('listLabel=');
  expect(source).toContain('cardsLabel=');
  expect(source).toContain('selectorLabel=');
  expect(source).toContain('showModeSelector');
  for (const slot of ['table', 'list', 'cards']) {
    expect(source).toContain(`slot="${slot}"`);
  }
};

describe('admin DataView composition for invoicing and media', () => {
  it.each([
    ['src/modules/invoicing/components/admin/InvoiceJournal.astro', 'colspan="4"'],
    ['src/modules/invoicing/components/admin/InvoiceCorrections.astro', 'colspan="5"'],
  ])('keeps the SSR table and adds list/cards views in %s', (path, emptyColspan) => {
    const source = read(path);

    expectThreeDataViews(source);
    expect(source).toContain('<table class="w-full text-sm">');
    expect(source).toContain(emptyColspan);
  });

  it('preserves the correction identity hooks in every rendered representation', () => {
    const source = read('src/modules/invoicing/components/admin/InvoiceCorrections.astro');

    expect(source.match(/data-correction-kind=\{note\.kind\}/g)).toHaveLength(3);
    expect(source.match(/data-correction-number=\{note\.number\}/g)).toHaveLength(3);
    expect(source).toContain('data-invoice-corrections');
  });

  it('moves static asset discovery and cards into the exported media module component', () => {
    const page = read('src/pages/admin/media.astro');
    const component = read('src/modules/media/components/admin/MediaStaticAssets.astro');
    const barrel = read('src/modules/media/admin/index.ts');

    expect(page).toContain("import { MediaStaticAssets, mediaTable } from '@/modules/media/admin';");
    expect(page).toContain('<MediaStaticAssets lang={lang} />');
    expect(page).not.toMatch(/const\s+staticAssets(?:Modules)?\s*=/);
    expect(page).not.toContain('staticAssets.map(');
    expect(page).not.toContain('data-copy-static={asset.url}');
    expect(page).not.toContain("import.meta.glob('../../assets/");
    expect(page).toContain("document.querySelectorAll('[data-copy-static]')");

    expect(barrel).toContain("export { default as MediaStaticAssets } from '../components/admin/MediaStaticAssets.astro';");
    expect(component).toContain("import.meta.glob('../../../../assets/");
    expect(component).toContain('const staticAssets = Object.entries(staticAssetsModules)');
    expect(component).toContain('data-copy-static={asset.url}');
    expectThreeDataViews(component);
  });
});
