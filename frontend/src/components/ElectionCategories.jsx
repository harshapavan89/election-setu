
import {
  House,
  Building2,
  Users,
  Landmark,
  CalendarDays,
  ClipboardCheck,
  Settings
} from "lucide-react";

import "./ElectionCategories.css";
import { useLanguage } from "../context/LanguageContext";

const categories = [
  {
    title: "Panchayat",
    subtitle: "Booth / Ward",
    icon: House
  },
  {
    title: "Municipal",
    subtitle: "Nagar Palika",
    icon: Building2
  },
  {
    title: "Zila Parishad",
    subtitle: "District Level",
    icon: Users
  },
  {
    title: "Assembly",
    subtitle: "Vidhan Sabha",
    icon: Landmark
  },
  {
    title: "Parliamentary",
    subtitle: "Lok Sabha",
    icon: Landmark
  },
  {
    title: "By-elections",
    subtitle: "Special Elections",
    icon: ClipboardCheck
  },
  {
    title: "Internal Party",
    subtitle: "Party Elections",
    icon: Users
  },
  {
    title: "Any Custom",
    subtitle: "Custom Election",
    icon: Settings
  }
];

const ElectionCategories = () => {
  const { t } = useLanguage(); 
  return (
    <section className="categories-section">

      <div className="categories-container">

        {categories.map((category, index) => {
          const Icon = category.icon;

          return (
            <div
              className="category-card"
              key={index}
            >
              <Icon size={27} strokeWidth={2.2} />

              <h3>{t("categories")[index]}</h3>

              <p>{t("categorySubtitles")[index]}</p>
            </div>
          );
        })}

      </div>

    </section>
  );
};

export default ElectionCategories;
