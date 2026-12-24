"use client";

import { useCallback } from "react";
import { useLocale } from "@/context/LocaleProvider";
import { localizeName } from "@/lib/translit";

/**
 * Renders a name that came from the electoral roll in the script the user
 * picked, so a Telugu speaker is not handed a page of Devanagari.
 *
 * Transliteration only — a name is never translated. Where the rendered
 * form differs from the roll, show the original too (the voter detail
 * screen does), because the printed roll a worker holds is the original.
 */
export function useLocalizedName() {
  const { locale } = useLocale();
  return useCallback((value: string | null | undefined) =>
    value ? localizeName(value, locale) : "", [locale]);
}
