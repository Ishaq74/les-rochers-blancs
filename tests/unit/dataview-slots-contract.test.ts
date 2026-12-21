import { globSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** Les slots nommés de DataView doivent être ses enfants directs. */
const SLOTS = ['list', 'table', 'cards'] as const;

function slotDepthViolations(block: string): Array<{ slot: string; line: number }> {
  const found: Array<{ slot: string; line: number }> = [];
  let depth = 0;
  let inTag = false;
  let tagDepth = 0;
  let tagLine = 0;
  let tagText = '';

  for (let i = 0; i < block.length; i++) {
    const ch = block[i];
    if (inTag) {
      if (ch === '>') {
        inTag = false;
        if (tagDepth > 0) {
          for (const slot of SLOTS) {
            if (tagText.includes(`slot="${slot}"`) || tagText.includes(`slot='${slot}'`)) {
              found.push({ slot, line: tagLine });
            }
          }
        }
        tagText = '';
        continue;
      }
      if (ch === '<') {
        inTag = true;
        tagDepth = depth;
        tagLine = block.slice(0, i).split('\n').length;
        tagText = '';
        continue;
      }
      tagText += ch;
      continue;
    }
    if (ch === '<') {
      inTag = true;
      tagDepth = depth;
      tagLine = block.slice(0, i).split('\n').length;
      tagText = '';
      continue;
    }
    if (ch === '{') { depth++; continue; }
    if (ch === '}') { depth--; continue; }
  }
  return found;
}

const dataViewFiles = globSync('src/**/*.astro').filter((file) =>
  readFileSync(file, 'utf8').includes('<DataView'),
);

describe('<DataView> — slots nommés', () => {
  it('trouve des composants qui utilisent DataView', () => {
    expect(dataViewFiles.length).toBeGreaterThan(0);
  });

  it.each(dataViewFiles)('%s ne place aucun slot nommé dans une expression', (file) => {
    const src = readFileSync(file, 'utf8');
    const open = src.indexOf('<DataView');
    const closeIdx = src.indexOf('</DataView>', open);
    const block = src.slice(open, closeIdx === -1 ? src.length : closeIdx);
    const violations = slotDepthViolations(block);
    expect(violations, violations.length
      ? 'Déplace la condition à l’intérieur du slot pour qu’Astro enregistre le slot nommé.'
      : '').toEqual([]);
  });
});

describe('<DataView> — auto-test du détecteur', () => {
  it('signale un slot nommé placé dans un ternaire', () => {
    const broken = [
      '<DataView a="1">',
      '  {rows.length === 0 ? (',
      '    <div slot="table">vide</div>',
      '  ) : (',
      '    <div slot="table">données</div>',
      '  )}',
      '</DataView>',
    ].join('\n');
    expect(slotDepthViolations(broken).map((v) => v.slot)).toContain('table');
  });

  it('accepte des slots passés directement', () => {
    const valid = [
      '<DataView a="1">',
      '  <div slot="table">table</div>',
      '  <div slot="list">liste</div>',
      '  <div slot="cards">cartes</div>',
      '</DataView>',
    ].join('\n');
    expect(slotDepthViolations(valid)).toEqual([]);
  });

  it('accepte une condition placée à l’intérieur du slot', () => {
    const valid = [
      '<DataView a="1">',
      '  <div slot="table">{rows.length === 0 ? <p>vide</p> : <Table />}</div>',
      '  <div slot="list">…</div>',
      '  <div slot="cards">…</div>',
      '</DataView>',
    ].join('\n');
    expect(slotDepthViolations(valid)).toEqual([]);
  });
});
