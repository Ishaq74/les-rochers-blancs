import { describe, expect, it } from 'vitest';
import { activeNaturalKeyGroups, naturalKeyMatches } from '@/core/seed-natural-keys';

const columns = new Set(['sectionKey', 'fieldKey', 'slug', 'id']);

describe('seed natural keys', () => {
  it('matches composite keys as tuples, never as a cartesian product', () => {
    const rows = [
      { sectionKey: 'hero', fieldKey: 'title' },
      { sectionKey: 'hero', fieldKey: 'subtitle' },
      { sectionKey: 'about', fieldKey: 'description' },
    ];
    const groups = activeNaturalKeyGroups([['sectionKey', 'fieldKey']], columns, rows);
    const matches = naturalKeyMatches(rows, groups).flat();

    expect(matches).toEqual([
      { sectionKey: 'hero', fieldKey: 'title' },
      { sectionKey: 'hero', fieldKey: 'subtitle' },
      { sectionKey: 'about', fieldKey: 'description' },
    ]);
    expect(matches).not.toContainEqual({ sectionKey: 'hero', fieldKey: 'description' });
    expect(matches).not.toContainEqual({ sectionKey: 'about', fieldKey: 'title' });
  });

  it('keeps default single-column keys as independent OR groups', () => {
    const rows = [{ id: 'a', slug: 'ski' }, { slug: 'vtt' }];
    const defaults = [['id'], ['slug'], ['settingKey'], ['sectionKey']] as const;
    const groups = activeNaturalKeyGroups(defaults, columns, rows);
    const matches = naturalKeyMatches(rows, groups);

    expect(matches).toEqual([
      [{ id: 'a' }, { slug: 'ski' }],
      [{ slug: 'vtt' }],
    ]);
  });

  it('drops groups whose columns are missing from the table', () => {
    const groups = activeNaturalKeyGroups([['sectionKey', 'fieldKey']], new Set(['slug']), []);
    expect(groups).toEqual([]);
  });
});
