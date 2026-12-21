import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const dataViewConsumers = [
  'src/components/admin/AdminTable.astro',
  'src/modules/gallery/components/admin/AdminGalleryList.astro',
  'src/modules/gallery/components/admin/GalleryRoomEditor.astro',
  'src/modules/invoicing/components/admin/InvoiceJournal.astro',
  'src/modules/invoicing/components/admin/InvoiceCorrections.astro',
  'src/modules/media/components/admin/MediaStaticAssets.astro',
] as const;

describe('DataView dans les listes administration', () => {
  it.each(dataViewConsumers)('%s compose le composant partagé', (file) => {
    const source = readFileSync(file, 'utf8');
    expect(source).toContain('DataView');
    expect(source).toContain('<DataView');
    for (const slot of ['list', 'table', 'cards']) {
      expect(source).toContain(`slot="${slot}"`);
    }
  });

  it('reprend le contrat responsive et persistant d’Atlaselle', () => {
    const source = readFileSync('src/components/admin/DataView.astro', 'utf8');
    expect(source).toContain("@/components/starwind/select");
    expect(source).toContain("atlaselle:admin:data-view");
    expect(source).toContain('astro:after-swap');
    expect(source).toContain('(min-width: 768px)');
    expect(source).toContain('starwind-select:change');
  });

  it('rend le libellé du sélecteur accessible et localisable', () => {
    const source = readFileSync('src/components/starwind/select/SelectTrigger.astro', 'utf8');
    expect(source).toContain('label?: string');
    expect(source).toContain('aria-label={label}');
  });

  it('couvre aussi la galerie hôtel et les assets statiques via leurs modules', () => {
    expect(readFileSync('src/pages/admin/hotel.astro', 'utf8')).toContain('AdminGalleryList');
    expect(readFileSync('src/pages/admin/media.astro', 'utf8')).toContain('MediaStaticAssets');
  });

  it('retente l’initialisation avant de marquer DataView comme câblé', () => {
    const source = readFileSync('src/components/admin/DataView.astro', 'utf8');
    const retry = source.indexOf('if (!selectEl && attempt < 5)');
    const bound = source.indexOf("if (container.dataset.bound === 'true') return;", retry);
    expect(retry).toBeGreaterThan(-1);
    expect(bound).toBeGreaterThan(retry);
    expect(source.slice(retry, bound)).not.toContain("container.dataset.bound = 'true'");
  });

  it('conserve les paramètres hors filtres dans le formulaire GET', () => {
    const source = readFileSync('src/components/admin/AdminTable.astro', 'utf8');
    expect(source).toContain('Object.entries(extraParams)');
    expect(source).toContain('!filters.some((filter) => filter.param === key)');
    expect(source).toContain('type="hidden" name={key} value={value}');
  });
});
