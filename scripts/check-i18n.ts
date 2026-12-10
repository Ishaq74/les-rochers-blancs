import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DEFAULT_LOCALE = "fr";

export function findMissingNamespaces(
  catalogues: Record<string, Record<string, unknown>>,
): Array<{ locale: string; namespace: string }> {
  const reference = catalogues[DEFAULT_LOCALE];
  if (!reference) return [{ locale: DEFAULT_LOCALE, namespace: "(catalogue)" }];

  const expected = Object.keys(reference);
  const missing: Array<{ locale: string; namespace: string }> = [];
  for (const [locale, catalogue] of Object.entries(catalogues)) {
    if (locale === DEFAULT_LOCALE) continue;
    for (const namespace of expected) {
      if (!(namespace in catalogue)) missing.push({ locale, namespace });
    }
  }
  return missing;
}

function main() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  const dir = path.resolve(here, "../src/i18n/locales");
  const catalogues: Record<string, Record<string, unknown>> = {};

  for (const file of fs.readdirSync(dir).filter((name) => name.endsWith(".json"))) {
    const locale = path.basename(file, ".json");
    catalogues[locale] = JSON.parse(fs.readFileSync(path.join(dir, file), "utf8"));
  }

  const missing = findMissingNamespaces(catalogues);
  if (missing.length > 0) {
    for (const item of missing) {
      console.error(`Missing namespace "${item.namespace}" in ${item.locale}`);
    }
    process.exit(1);
  }

  console.log(`i18n: ${Object.keys(catalogues).length} catalogues, namespaces aligned.`);
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) main();
