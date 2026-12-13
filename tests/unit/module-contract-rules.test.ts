import { describe, expect, it } from 'vitest';
import { buildsRowsInClient, clientRowRenderers } from '@/core/module-contract-rules';

describe('module contract rules', () => {
  it('détecte un helper de rendu de liste côté client', () => {
    const fixture = `
      <script is:inline>
        function renderClientList(items) {
          tbody.innerHTML = items.map(r => '<tr><td>' + r.name + '</td></tr>').join('');
        }
        window.renderClientList(items);
      </script>`;
    expect(clientRowRenderers(fixture)).toEqual(['window.renderClientList(']);
    expect(buildsRowsInClient(fixture)).toBe(true);
  });

  it('autorise le renderer de l’éditeur CMS', () => {
    const fixture = `<script is:inline>window.renderCmsSectionRow(row, section, index, ctx);</script>`;
    expect(clientRowRenderers(fixture)).toEqual([]);
  });

  it('détecte les lignes construites par concaténation sans helper dédié', () => {
    const fixture = `tbody.innerHTML = items.map((item) => '<tr><td>' + item.name + '</td></tr>').join('');`;
    expect(clientRowRenderers(fixture)).toEqual([]);
    expect(buildsRowsInClient(fixture)).toBe(true);
  });

  it('ignore les mises à jour de texte qui ne construisent pas de lignes', () => {
    const fixture = `<script>label.innerHTML = '<p>Chargement…</p>';</script>`;
    expect(buildsRowsInClient(fixture)).toBe(false);
  });
});
