"use client";

/**
 * Compatibility layer for the ported marketing site.
 *
 * The original Vite app had its own flat LanguageContext. Rather than rewrite
 * those components onto the app zone's namespaced i18n — which would mean
 * touching every marketing file and re-checking the whole public site — the
 * old dictionary is kept here verbatim and bound to the single LocaleProvider,
 * so the navbar switcher and the app share one language setting.
 *
 * `t` returns a string; `tList` returns a list. The original `t` returned both
 * and the category subtitles silently rendered one letter per card when a key
 * was missing. Splitting the two makes that impossible.
 */

import { useCallback, useMemo } from "react";
import { useLocale } from "@/context/LocaleProvider";
import type { Locale } from "@/i18n";

type Strings = Record<string, string>;
type Lists = Record<string, string[]>;

const strings: Record<Locale, Strings> = {
  en: {
    home: "Home",
    updates: "Updates",
    features: "Features",
    solutions: "Solutions",
    resources: "Resources",
    about: "About",
    heroTag: "India's Complete Election Management Platform",
    heroLine1: "From",
    booth: "Booth",
    heroLine2: "to",
    bharat: "Bharat",
    heroDescription:
      "Manage surveys, teams, campaigns and on-ground execution with efficiency.",
    startNow: "Start Now",
    watchDemo: "Watch Demo",
    featuresHeading: "Everything You Need for a Winning Campaign",
    exploreFeatures: "Explore All Features",
    openApp: "Open App",
  },
  hi: {
    home: "होम",
    updates: "अपडेट्स",
    features: "विशेषताएँ",
    solutions: "समाधान",
    resources: "संसाधन",
    about: "हमारे बारे में",
    heroTag: "भारत का संपूर्ण चुनाव प्रबंधन प्लेटफॉर्म",
    heroLine1: "बूथ से",
    booth: "भारत",
    heroLine2: "तक",
    bharat: "भारत",
    heroDescription: "सर्वेक्षण, टीम और अभियान प्रबंधन को आसानी से संचालित करें।",
    startNow: "अभी शुरू करें",
    watchDemo: "डेमो देखें",
    featuresHeading: "एक सफल अभियान के लिए आवश्यक सब कुछ",
    exploreFeatures: "सभी विशेषताएँ देखें",
    openApp: "ऐप खोलें",
  },
  te: {
    home: "హోమ్",
    updates: "అప్‌డేట్స్",
    features: "ఫీచర్లు",
    solutions: "పరిష్కారాలు",
    resources: "వనరులు",
    about: "మా గురించి",
    heroTag: "భారతదేశ పూర్తి ఎన్నికల నిర్వహణ ప్లాట్‌ఫారమ్",
    heroLine1: "బూత్ నుండి",
    booth: "భారత్",
    heroLine2: "వరకు",
    bharat: "భారత్",
    heroDescription: "సర్వేలు, బృందాలు, ప్రచార కార్యక్రమాలను సమర్థవంతంగా నిర్వహించండి.",
    startNow: "ప్రారంభించండి",
    watchDemo: "డెమో చూడండి",
    featuresHeading: "విజయవంతమైన ప్రచారానికి కావాల్సినవన్నీ",
    exploreFeatures: "అన్ని ఫీచర్లు చూడండి",
    openApp: "యాప్ తెరవండి",
  },
};

const lists: Record<Locale, Lists> = {
  en: {
    categories: [
      "Panchayat", "Municipal", "Zila Parishad", "Assembly",
      "Parliamentary", "By-elections", "Internal Party", "Any Custom",
    ],
    categorySubtitles: [
      "Booth / Ward", "Nagar Palika", "District Level", "Vidhan Sabha",
      "Lok Sabha", "Special Elections", "Party Elections", "Custom Election",
    ],
  },
  hi: {
    categories: [
      "पंचायत", "नगरपालिका", "जिला परिषद", "विधानसभा",
      "संसदीय", "उपचुनाव", "पार्टी चुनाव", "अन्य चुनाव",
    ],
    categorySubtitles: [
      "बूथ / वार्ड", "नगर पालिका", "जिला स्तर", "विधान सभा",
      "लोक सभा", "विशेष चुनाव", "पार्टी चुनाव", "कस्टम चुनाव",
    ],
  },
  te: {
    categories: [
      "పంచాయతీ", "మున్సిపాలిటీ", "జిల్లా పరిషత్", "అసెంబ్లీ",
      "పార్లమెంటరీ", "ఉప ఎన్నికలు", "పార్టీ ఎన్నికలు", "ఇతర ఎన్నికలు",
    ],
    categorySubtitles: [
      "బూత్ / వార్డు", "నగర పాలిక", "జిల్లా స్థాయి", "విధాన సభ",
      "లోక్ సభ", "ప్రత్యేక ఎన్నికలు", "పార్టీ ఎన్నికలు", "కస్టమ్ ఎన్నికలు",
    ],
  },
};

export function useLanguage() {
  const { locale, setLocale } = useLocale();

  const t = useCallback(
    (key: string): string => strings[locale]?.[key] ?? strings.en[key] ?? key,
    [locale],
  );

  const tList = useCallback(
    (key: string): string[] => lists[locale]?.[key] ?? lists.en[key] ?? [],
    [locale],
  );

  return useMemo(
    () => ({ language: locale, setLanguage: setLocale, t, tList }),
    [locale, setLocale, t, tList],
  );
}
