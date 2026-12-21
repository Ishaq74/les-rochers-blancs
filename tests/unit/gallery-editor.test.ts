import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(
  resolve(process.cwd(), 'src/modules/gallery/components/admin/GalleryRoomEditor.astro'),
  'utf8',
);
const roomsSource = readFileSync(resolve(process.cwd(), 'src/pages/admin/rooms.astro'), 'utf8');
const galleryListSource = readFileSync(
  resolve(process.cwd(), 'src/modules/gallery/components/admin/AdminGalleryList.astro'),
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

describe('éditeur de galerie des chambres : script client', () => {
  it('ne place aucun import dans un script define:vars inline', () => {
    // Un script `define:vars` est rendu en <script> classique : le navigateur
    // lève « Cannot use import statement outside a module » et les boutons meurent.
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
    expect(source).toContain('data-gallery-room-editor');
    expect(source).toContain('sectionKey, entityId, deleteLabel, editLabel, locales: LOCALES, labels, images: editorImages');
  });

  it('câble Modifier / Supprimer / déplacer et le formulaire de création', () => {
    const body = bundledScripts()[0].body;
    // Les données passent par le DOM SSR, pas par du code client injecté.
    expect(body).toContain("JSON.parse(editor.dataset.config ?? '{}')");
    expect(body).toContain("'[data-gallery-room-editor]'");
    expect(body).toContain('[data-gallery-edit]');
    expect(body).toContain('[data-gallery-delete]');
    expect(body).toContain('[data-gallery-move]');
    expect(body).toContain("addEventListener('click'");
    expect(body).toContain('galleryActions.deleteGalleryImage({ id })');
    expect(body).toContain('moveImage(moveButton.dataset.galleryId, moveButton.dataset.galleryMove)');
    expect(body).toContain('galleryActions.saveGalleryImage(imagePayload(current');
    expect(body).toContain('galleryActions.saveGalleryImage(imagePayload(neighbour');
    expect(body).toContain("form.addEventListener('submit'");
    expect(body).toContain('galleryActions.saveGalleryImage(payload)');
    expect(body.match(/window\.location\.reload\(\)/g)?.length).toBeGreaterThanOrEqual(3);

    // Chaque vue SSR porte les boutons et leur charge utile complète.
    expect(source.match(/data-gallery-edit=\{JSON\.stringify\(image\)\}/g)).toHaveLength(3);
    expect(source.match(/data-gallery-delete=\{image\.id\}/g)).toHaveLength(3);
    expect(source.match(/data-gallery-id=\{image\.id\}/g)).toHaveLength(6);
  });
});

describe('galeries admin : rendu SSR dans DataView', () => {
  it('fournit les trois vues directes sans reconstruire les cartes côté client', () => {
    expect(source).toContain("import DataView from '@/components/admin/DataView.astro'");
    expect(source).toContain('<DataView');
    expect(source.match(/slot="(?:list|table|cards)"/g)).toHaveLength(3);
    expect(source).toContain('slot="list"');
    expect(source).toContain('slot="table"');
    expect(source).toContain('slot="cards"');
    expect(source.match(/images\.map\(\(image, index\)/g)).toHaveLength(3);

    const body = bundledScripts()[0].body;
    expect(body).not.toContain('listGallery');
    expect(body).not.toContain('.innerHTML');
    expect(body).not.toContain('function card(');
    expect(source).not.toContain('escapeAttr');
  });

  it('sélectionne une chambre par formulaire GET et recharge sa galerie via entityId', () => {
    expect(source).toContain('<form method="get" action="/admin/rooms"');
    expect(source).toContain('name="entityId"');
    expect(source).toContain('name="q" value={query.q}');
    expect(source).toContain('name="page" value={query.page}');
    expect(source).toContain('name="sort" value={query.sort}');
    expect(source).toContain('selected={room.id === entityId}');
    expect(source).toContain('entityId: entityId || undefined');
    expect(source).toContain('Math.max(-1, ...images.map((image) => image.sortOrder ?? 0)) + 1');
    expect(roomsSource).toContain("const entityId = Astro.url.searchParams.get('entityId')?.trim() || undefined;");
    expect(roomsSource).toContain("galleryLoaders.listAdminGallery('rooms', entityId)");
    expect(roomsSource).toContain('lang={lang} entityId={entityId}');
    expect(roomsSource.match(/activeFilters: \{ sort, entityId: entityId \?\? '' \}/g)).toHaveLength(2);
  });

  it('conserve toutes les actions globales dans les trois vues sans identifiant dupliqué', () => {
    expect(galleryListSource).toContain("import DataView from '@/components/admin/DataView.astro'");
    expect(galleryListSource.match(/slot="(?:list|table|cards)"/g)).toHaveLength(3);
    expect(galleryListSource.match(/movePhoto\('/g)).toHaveLength(6);
    expect(galleryListSource.match(/editPhoto\('/g)).toHaveLength(3);
    expect(galleryListSource.match(/deletePhoto\('/g)).toHaveLength(3);

    const ids = [...galleryListSource.matchAll(/\sid="([^"]+)"/g)].map((match) => match[1]);
    expect(ids).toContain('gallery-list');
    expect(ids).toContain('gallery-empty');
    expect(new Set(ids).size).toBe(ids.length);
  });
});
