import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  DEFAULT_LOCALE,
  type Catalogues,
  extractUsedKeys,
  findDynamicKeyFamilies,
  findLocaleDrift,
  findMissingDefaultKeys,
  findMissingKeys,
} from "../src/core/catalogue";

export function findMissingNamespaces(
  catalogues: Catalogues,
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
  const localesDir = path.resolve(here, "../src/i18n/locales");
  const catalogues: Catalogues = {};

  for (const file of fs.readdirSync(localesDir).filter((name) => name.endsWith(".json"))) {
    const locale = path.basename(file, ".json");
    catalogues[locale] = JSON.parse(fs.readFileSync(path.join(localesDir, file), "utf8"));
  }

  const usedKeys = extractUsedKeys(path.resolve(here, "../src"));
  const families = findDynamicKeyFamilies(path.resolve(here, "../src"));
  for (const family of families) {
    for (const value of family.values) {
      usedKeys.add(`${family.prefix}${value}${family.suffix}`);
    }
  }
  const namespaces = findMissingNamespaces(catalogues);
  const drift = findLocaleDrift(catalogues);
  const missingDefaultKeys = findMissingDefaultKeys(catalogues, usedKeys);
  const missingKeys = findMissingKeys(catalogues);

  if (namespaces.length > 0 || drift.length > 0 || missingDefaultKeys.length > 0 || missingKeys.length > 0) {
    for (const item of namespaces) {
      console.error(`Missing namespace "${item.namespace}" in ${item.locale}`);
    }
    for (const item of drift) {
      console.error(`Locale ${item.locale}: ${item.problem}`);
    }
    for (const key of missingDefaultKeys) {
      console.error(`Missing used key "${key}" in default locale ${DEFAULT_LOCALE}`);
    }
    for (const item of missingKeys) {
      console.error(`Missing key "${item.key}" in ${item.locale}`);
    }
    process.exit(1);
  }

  console.log(
    `i18n: ${Object.keys(catalogues).length} catalogues, ${usedKeys.size} used keys (${families.reduce((total, family) => total + family.values.length, 0)} from interpolated families) present in ${DEFAULT_LOCALE}.`,
  );
}

const invokedPath = process.argv[1] ? path.resolve(process.argv[1]) : "";
if (invokedPath === fileURLToPath(import.meta.url)) main();
