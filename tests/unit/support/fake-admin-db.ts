/**
 * Database factice pour les loaders d'administration : chaque appel à select
 * consomme la suite de résultats fournie et enregistre les arguments de filtre.
 */
export function fakeAdminDb(results: unknown[][]) {
  const state = {
    whereArgs: [] as unknown[],
    offsets: [] as number[],
    limits: [] as number[],
  };
  let index = 0;

  const chainFor = (rows: unknown[]) => {
    const chain: Record<string, unknown> = {
      from: () => chain,
      innerJoin: () => chain,
      leftJoin: () => chain,
      groupBy: () => chain,
      where: (condition: unknown) => {
        state.whereArgs.push(condition);
        return chain;
      },
      orderBy: () => chain,
      limit: (value: number) => {
        state.limits.push(value);
        return chain;
      },
      offset: async (value: number) => {
        state.offsets.push(value);
        return rows;
      },
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(rows).then(resolve, reject),
    };
    return chain;
  };

  const next = () => chainFor(results[index++] ?? []);
  return {
    database: { select: next, selectDistinct: next },
    state,
  };
}
