const ALLOWED_RENDERERS = new Set(['window.renderCmsSectionRow(']);

/** Helpers de rendu de liste encore définis ou appelés côté client. */
export function clientRowRenderers(source: string): string[] {
  return (source.match(/window\.render\w+\(/g) ?? []).filter((call) => !ALLOWED_RENDERERS.has(call));
}

/** Lignes construites par concaténation de HTML dans un script client. */
export function buildsRowsInClient(source: string): boolean {
  return source.split('\n').some((line) =>
    /\.innerHTML\s*=/.test(line) && /<(tr|td|article|li)\b/.test(line));
}
