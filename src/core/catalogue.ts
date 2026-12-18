import fs from "node:fs";
import path from "node:path";
import ar from "../i18n/locales/ar.json";
import en from "../i18n/locales/en.json";
import fr from "../i18n/locales/fr.json";
import zh from "../i18n/locales/zh.json";

export const LOCALES = ["fr", "en", "ar", "zh"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE = "fr";
export const RTL_LOCALES: Locale[] = ["ar"];

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

/** Preserve the current page, query string and hash when changing language. */
export function switchLocaleHref(currentUrl: URL, targetLocale: Locale): string {
  const pathname = currentUrl.pathname === "/"
    ? `/${targetLocale}/`
    : currentUrl.pathname.replace(/^\/[^/]+(?=\/|$)/, `/${targetLocale}`);
  return `${pathname}${currentUrl.search}${currentUrl.hash}`;
}

export type Catalogues = Record<string, Record<string, unknown>>;

export const translations: Catalogues = {
  fr: fr as Record<string, unknown>,
  en: en as Record<string, unknown>,
  ar: ar as Record<string, unknown>,
  zh: zh as Record<string, unknown>,
};

function lookup(catalogue: Record<string, unknown> | undefined, key: string): unknown {
  let current: unknown = catalogue;
  for (const part of key.split(".")) {
    if (current == null || typeof current !== "object") return undefined;
    current = (current as Record<string, unknown>)[part];
  }
  return current;
}

export function getTranslation(key: string, locale: string, catalogues: Catalogues = translations): string {
  const normalized = locale.split("-")[0];
  const value = lookup(catalogues[normalized], key) ?? lookup(catalogues[DEFAULT_LOCALE], key);
  if (typeof value !== "string") {
    throw new Error(`Missing translation "${key}" for locale "${locale}"`);
  }
  return value;
}

export function getCatalogueSection(
  section: string,
  locale: string,
  catalogues: Catalogues = translations,
): Record<string, unknown> {
  const normalized = locale.split("-")[0];
  const value =
    lookup(catalogues[normalized], section) ?? lookup(catalogues[DEFAULT_LOCALE], section);
  if (value == null || typeof value !== "object") {
    throw new Error(`Missing translation section "${section}" for locale "${locale}"`);
  }
  return value as Record<string, unknown>;
}

export function findMissingDefaultKeys(catalogues: Catalogues, usedKeys: Iterable<string>): string[] {
  const reference = catalogues[DEFAULT_LOCALE];
  if (!reference) return [...usedKeys];
  return [...usedKeys].filter((key) => lookup(reference, key) === undefined);
}

export function findLocaleDrift(
  catalogues: Catalogues,
): Array<{ locale: string; problem: "unknown" | "missing" }> {
  const drift: Array<{ locale: string; problem: "unknown" | "missing" }> = [];
  for (const locale of Object.keys(catalogues)) {
    if (!LOCALES.includes(locale as Locale)) drift.push({ locale, problem: "unknown" });
  }
  for (const locale of LOCALES) {
    if (!(locale in catalogues)) drift.push({ locale, problem: "missing" });
  }
  return drift;
}

export function findMissingKeys(
  catalogues: Record<string, Record<string, unknown>>,
): Array<{ locale: string; key: string }> {
  const flatten = (value: unknown, prefix = ''): string[] => {
    if (value == null || typeof value !== 'object' || Array.isArray(value)) return [prefix];
    return Object.entries(value as Record<string, unknown>).flatMap(([key, child]) =>
      flatten(child, prefix ? `${prefix}.${key}` : key),
    );
  };
  const expected = new Set(flatten(catalogues[DEFAULT_LOCALE]));
  const missing: Array<{ locale: string; key: string }> = [];
  for (const [locale, catalogue] of Object.entries(catalogues)) {
    if (locale === DEFAULT_LOCALE) continue;
    const actual = new Set(flatten(catalogue));
    for (const key of expected) {
      if (!actual.has(key)) missing.push({ locale, key });
    }
  }
  return missing;
}

export function extractUsedKeys(rootDir: string): Set<string> {
  const used = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|astro|mjs)$/.test(entry.name)) {
        const source = fs.readFileSync(full, "utf8");
        for (const match of source.matchAll(/\bt\(['"]([^'"]+)['"]/g)) used.add(match[1]);
        for (const match of source.matchAll(/\b(?:cms|sectionText|text)\(([^)]*)\)/g)) {
          const strings = [...match[1].matchAll(/['"]([^'"]*)['"]/g)].map((item) => item[1]);
          const fallbackKey = strings.slice(2).find((value) => value.includes("."));
          const key = fallbackKey ?? `${strings[0]}.${strings[1]}`;
          if (key.split(".").every((part) => part && part !== "undefined")) used.add(key);
        }
      }
    }
  };
  walk(rootDir);
  return used;
}

export interface DynamicKeyFamily {
  prefix: string;
  suffix: string;
  values: string[];
}

/**
 * Clés construites par interpolation, par exemple t(`settings.categories.${value}`).
 * Les valeurs possibles sont lues dans les tableaux littéraux du même fichier :
 * une valeur oubliée dans un catalogue est ainsi détectable comme une clé manquante.
 */
export function findDynamicKeyFamilies(rootDir: string): DynamicKeyFamily[] {
  const families: DynamicKeyFamily[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|astro|mjs)$/.test(entry.name)) {
        const source = fs.readFileSync(full, "utf8");
        const arrays = new Map<string, string[]>();
        for (const match of source.matchAll(/\b(?:const|let)\s+(\w+)\s*(?::[^=]+)?=\s*\[([^\]]*)\]/g)) {
          const values = [...match[2].matchAll(/['"`]([^'"`]+)['"`]/g)]
            .map((item) => item[1])
            .filter((value) => /^[\w-]+$/.test(value));
          if (values.length > 0) arrays.set(match[1], values);
        }
        for (const match of source.matchAll(/\bt\(\s*`([^`]*)\$\{([^}]+)\}([^`]*)`/g)) {
          const expression = match[2].trim();
          const escaped = expression.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          const membership = source.match(new RegExp(`\\b(\\w+)\\.includes\\(\\s*${escaped}\\s*\\)`));
          const allArrays = [...arrays.values()];
          const values =
            arrays.get(expression) ??
            (membership ? arrays.get(membership[1]) : undefined) ??
            (allArrays.length === 1 ? allArrays[0] : undefined);
          if (values && match[1].includes(".")) {
            families.push({ prefix: match[1], suffix: match[3], values });
          }
        }
      }
    }
  };
  walk(rootDir);
  return families;
}
