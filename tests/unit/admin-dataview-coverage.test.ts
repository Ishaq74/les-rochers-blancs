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

  it('reprend le contrat responsive et persistant avec un groupe de boutons', () => {
    const source = readFileSync('src/components/admin/DataView.astro', 'utf8');
    expect(source).toContain("@/components/starwind/button-group");
    expect(source).toContain("atlaselle:admin:data-view");
    expect(source).toContain('astro:after-swap');
    expect(source).toContain('(min-width: 768px)');
    expect(source).toContain('data-view-mode');
    expect(source).toContain('aria-pressed');
    expect(source).not.toContain("@/components/starwind/select");
  });

  it('rend le groupe de vues accessible et localisable', () => {
    const source = readFileSync('src/components/admin/DataView.astro', 'utf8');
    expect(source).toContain('selectorLabel?: string');
    expect(source).toContain('aria-label={selectorLabel');
    expect(source).toContain('title={mode.label}');
  });

  it('couvre aussi la galerie hôtel et les assets statiques via leurs modules', () => {
    expect(readFileSync('src/pages/admin/hotel.astro', 'utf8')).toContain('AdminGalleryList');
    expect(readFileSync('src/pages/admin/media.astro', 'utf8')).toContain('MediaStaticAssets');
  });

  it('expose les modes disponibles dès le HTML pour une initialisation immédiate', () => {
    const source = readFileSync('src/components/admin/DataView.astro', 'utf8');
    expect(source).toContain('data-modes={modes.map((mode) => mode.value).join');
    expect(source).toContain('function availableModes');
    expect(source.indexOf('applyMode(container,')).toBeLessThan(source.indexOf("container.dataset.bound = 'true'"));
  });

  it('conserve les paramètres hors filtres dans le formulaire GET', () => {
    const source = readFileSync('src/components/admin/AdminTable.astro', 'utf8');
    expect(source).toContain('Object.entries(extraParams)');
    expect(source).toContain('!filters.some((filter) => filter.param === key)');
    expect(source).toContain('type="hidden" name={key} value={value}');
  });
});
