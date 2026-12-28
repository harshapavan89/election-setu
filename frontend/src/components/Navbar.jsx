
import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Globe,
  ChevronDown,
  Check
} from "lucide-react";

import { useLanguage } from "../context/LanguageContext";
import FeaturesDropdown from "./FeaturesDropdown";
import SolutionsDropdown from "./SolutionsDropdown";
import "./Navbar.css";

const languages = [
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "हिंदी", native: "Hindi" },
  { code: "te", name: "తెలుగు", native: "Telugu" }
];

const Navbar = () => {

  const { language, setLanguage, t } = useLanguage();

  const [open, setOpen] = useState(false);

  const selectedLanguage = languages.find(
    (item) => item.code === language
  );
const links = [
  ["home", "#home"],
  ["updates", "#updates"],
  ["resources", "#resources"],
  ["about", "#about"]
];

  const handleLanguageChange = (code) => {
    setLanguage(code);
    setOpen(false);
  };

  return (
    <header className="navbar">

      <div className="navbar-inner">

        <a href="#home" className="logo">
          <img src="/logo-mark.png" alt="" />
          <span className="logo-word">Voter Mitra</span>
        </a>

        <nav className="nav-links">

  <a href="#home">{t("home")}</a>

  <a href="#updates">{t("updates")}</a>

  <FeaturesDropdown />

  <SolutionsDropdown />

  <a href="#resources">{t("resources")}</a>

  <a href="#about">{t("about")}</a>

</nav>

        {/* LANGUAGE DROPDOWN */}

        <div className="language-wrapper">

          <button
            className={`language-btn ${open ? "language-active" : ""}`}
            onClick={() => setOpen(!open)}
            aria-expanded={open}
          >

            <span className="globe-icon">
              <Globe size={18}/>
            </span>

            {selectedLanguage.name}

            <ChevronDown
              size={15}
              className={open ? "rotate-arrow" : ""}
            />

          </button>

          {open && (

            <div className="language-dropdown">

              {languages.map((item) => (

                <button
                  key={item.code}
                  className={`language-option ${
                    language === item.code
                      ? "selected-language"
                      : ""
                  }`}
                  onClick={() =>
                    handleLanguageChange(item.code)
                  }
                >

                  <span>{item.name}</span>

                  <span className="language-right">

                    {item.native}

                    {language === item.code && (
                      <Check size={17}/>
                    )}

                  </span>

                </button>

              ))}

            </div>

          )}

        </div>

      </div>

    </header>
  );
};

export default Navbar;
