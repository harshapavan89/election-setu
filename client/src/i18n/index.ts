import { hi, type Dictionary } from "./hi";
import { en } from "./en";
import { te } from "./te";
import type { PartialTranslations, Translations } from "./types";

export type Locale = "hi" | "en" | "te";

export const LOCALES: { code: Locale; label: string; native: string }[] = [
  { code: "hi", label: "हिंदी", native: "Hindi" },
  { code: "en", label: "English", native: "English" },
  { code: "te", label: "తెలుగు", native: "Telugu" },
];

const dictionaries: Record<Locale, Translations | PartialTranslations> = {
  hi: hi as unknown as Translations,
  en,
  te,
};

export type Namespace = keyof Dictionary;
export type Key<N extends Namespace> = keyof Dictionary[N] & string;

/**
 * Look a string up with a fallback chain: requested locale → English → Hindi.
 * `vars` fills {placeholders}; a missing variable is left visible rather than
 * printed as "undefined", so a bad call is obvious in review.
 */
export function translate<N extends Namespace>(
  locale: Locale,
  namespace: N,
  key: Key<N>,
  vars?: Record<string, string | number>,
): string {
  const chain: Locale[] = locale === "hi" ? ["hi", "en"] : [locale, "en", "hi"];

  let value: string | undefined;
  for (const code of chain) {
    const ns = (dictionaries[code] as Record<string, Record<string, string>>)[namespace];
    if (ns && typeof ns[key] === "string") {
      value = ns[key];
      break;
    }
  }

  if (value === undefined) return `${namespace}.${key}`;
  if (!vars) return value;

  return value.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export { hi, en, te };
export type { Dictionary, Translations, PartialTranslations };
