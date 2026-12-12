export type SeedRow = Record<string, unknown>;
export type NaturalKeyGroups = readonly (readonly string[])[];

/** Groupes utilisables : colonnes réelles et présentes dans au moins une ligne. */
export function activeNaturalKeyGroups(
  groups: NaturalKeyGroups,
  columns: ReadonlySet<string>,
  rows: readonly SeedRow[],
): NaturalKeyGroups {
  return groups
    .map((group) => group.filter((key) => columns.has(key) && rows.some((row) => typeof row[key] === 'string')))
    .filter((group) => group.length > 0);
}

/**
 * Une clé composite se compare ligne par ligne : chaque ligne produit ses
 * propres tuples. Aucun produit cartésien entre les colonnes de clés.
 */
export function naturalKeyMatches(
  rows: readonly SeedRow[],
  groups: NaturalKeyGroups,
): Array<Array<Record<string, string>>> {
  return rows
    .map((row) => groups
      .filter((group) => group.every((key) => typeof row[key] === 'string'))
      .map((group) => Object.fromEntries(group.map((key) => [key, String(row[key])]))))
    .filter((matches) => matches.length > 0);
}
