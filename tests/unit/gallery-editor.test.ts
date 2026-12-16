import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const source = readFileSync(
  resolve(process.cwd(), 'src/modules/gallery/components/admin/GalleryRoomEditor.astro'),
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
    expect(source).toContain(
      'data-config={JSON.stringify({ sectionKey, deleteLabel, editLabel, locales: LOCALES, labels })}',
    );
  });

  it('câble encore Modifier / Supprimer et le formulaire de création', () => {
    const body = bundledScripts()[0].body;
    // Les données passent par le DOM, pas par du code client injecté.
    expect(body).toContain("JSON.parse(editor.dataset.config ?? '{}')");
    expect(body).toContain("'[data-gallery-room-editor]'");
    expect(body).toContain('[data-gallery-edit]');
    expect(body).toContain('[data-gallery-delete]');
    expect(body).toContain("addEventListener('click'");
    expect(body).toContain('galleryActions.deleteGalleryImage({ id })');
    expect(body).toContain('galleryActions.listGallery(');
    expect(body).toContain("form.addEventListener('submit'");
    expect(body).toContain('galleryActions.saveGalleryImage(payload)');
    // Le serveur rend toujours les boutons et leur charge utile.
    expect(source).toContain('data-gallery-edit={JSON.stringify(image)}');
    expect(source).toContain('data-gallery-delete={image.id}');
  });
});
