import { ar as arDateFns, enUS, fr as frDateFns, zhCN } from "date-fns/locale";
import {
  RTL_LOCALES,
  getCatalogueSection,
  getTranslation,
} from "@/core/catalogue";

export {
  DEFAULT_LOCALE,
  LOCALES,
  RTL_LOCALES,
  getCatalogueSection,
  getTranslation,
} from "@/core/catalogue";
export type { Locale } from "@/core/catalogue";

export const t = getTranslation;
export const getSection = getCatalogueSection;

export function isRtl(locale: string): boolean {
  return (RTL_LOCALES as string[]).includes(locale.split("-")[0]);
}

export function getDateFnsLocale(locale: string) {
  switch (locale.split("-")[0]) {
    case "fr":
      return frDateFns;
    case "ar":
      return arDateFns;
    case "zh":
      return zhCN;
    default:
      return enUS;
  }
}

export function getIntlLocale(locale: string) {
  switch (locale.split("-")[0]) {
    case "fr":
      return "fr-FR";
    case "ar":
      return "ar";
    case "zh":
      return "zh-CN";
    default:
      return "en-US";
  }
}
