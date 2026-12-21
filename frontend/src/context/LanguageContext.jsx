
import { createContext, useContext, useState } from "react";

const LanguageContext = createContext();

const translations = {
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

    categories: [
      "Panchayat",
      "Municipal",
      "Zila Parishad",
      "Assembly",
      "Parliamentary",
      "By-elections",
      "Internal Party",
      "Any Custom"
    ],

    featuresHeading: "Everything You Need for a Winning Campaign",
    exploreFeatures: "Explore All Features"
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

    heroDescription:
      "सर्वेक्षण, टीम और अभियान प्रबंधन को आसानी से संचालित करें।",

    startNow: "अभी शुरू करें",
    watchDemo: "डेमो देखें",

    categories: [
      "पंचायत",
      "नगरपालिका",
      "जिला परिषद",
      "विधानसभा",
      "संसदीय",
      "उपचुनाव",
      "पार्टी चुनाव",
      "अन्य चुनाव"
    ],

    featuresHeading: "एक सफल अभियान के लिए आवश्यक सब कुछ",
    exploreFeatures: "सभी विशेषताएँ देखें"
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

    heroDescription:
      "సర్వేలు, బృందాలు, ప్రచార కార్యక్రమాలను సమర్థవంతంగా నిర్వహించండి.",

    startNow: "ప్రారంభించండి",
    watchDemo: "డెమో చూడండి",

    categories: [
      "పంచాయతీ",
      "మున్సిపాలిటీ",
      "జిల్లా పరిషత్",
      "అసెంబ్లీ",
      "పార్లమెంటరీ",
      "ఉప ఎన్నికలు",
      "పార్టీ ఎన్నికలు",
      "ఇతర ఎన్నికలు"
    ],

    featuresHeading: "విజయవంతమైన ప్రచారానికి కావాల్సినవన్నీ",
    exploreFeatures: "అన్ని ఫీచర్లు చూడండి"
  }
};

export const LanguageProvider = ({ children }) => {

  const [language, setLanguage] = useState("en");

  const t = (key) => {
    return translations[language][key] ??
      translations.en[key] ??
      key;
  };

  return (
    <LanguageContext.Provider
      value={{
        language,
        setLanguage,
        t
      }}
    >
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  return useContext(LanguageContext);
};
