"use client";

import { useState } from "react";
import Link from "next/link";
import { Globe, ChevronDown, Check, Menu, X } from "lucide-react";

import { useLanguage } from "./LanguageCompat";
import type { Locale } from "@/i18n";
import FeaturesDropdown from "./FeaturesDropdown";
import SolutionsDropdown from "./SolutionsDropdown";
import "./Navbar.css";
import "./NavbarMobile.css";

const languages: { code: Locale; name: string; native: string }[] = [
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "हिंदी", native: "Hindi" },
  { code: "te", name: "తెలుగు", native: "Telugu" },
];

const Navbar = () => {
  const { language, setLanguage, t } = useLanguage();

  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  const selectedLanguage = languages.find((item) => item.code === language);

  const handleLanguageChange = (code: Locale) => {
    setLanguage(code);
    setOpen(false);
  };

  return (
    <header className="navbar">
      <div className="navbar-inner">
        {/* The logo used to be a hash anchor, which went nowhere from a
            feature or solution page. It is a route link now. */}
        <Link href="/" className="logo">
          <img src="/logo-mark.png" alt="" />
          <span className="logo-word">Voter Mitra</span>
        </Link>

        <nav className="nav-links">
          <Link href="/">{t("home")}</Link>

          <Link href="/#updates">{t("updates")}</Link>

          <FeaturesDropdown />

          <SolutionsDropdown />

          <Link href="/how-it-works">{t("resources")}</Link>

          <Link href="/#about">{t("about")}</Link>
        </nav>

        {/* LANGUAGE DROPDOWN */}

        <div className="language-wrapper">
          <button
            className={`language-btn ${open ? "language-active" : ""}`}
            onClick={() => setOpen(!open)}
            aria-expanded={open}
          >
            <span className="globe-icon">
              <Globe size={18} />
            </span>

            {selectedLanguage?.name ?? "English"}

            <ChevronDown size={15} className={open ? "rotate-arrow" : ""} />
          </button>

          {open && (
            <div className="language-dropdown">
              {languages.map((item) => (
                <button
                  key={item.code}
                  className={`language-option ${
                    language === item.code ? "selected-language" : ""
                  }`}
                  onClick={() => handleLanguageChange(item.code)}
                >
                  <span>{item.name}</span>

                  <span className="language-right">
                    {item.native}

                    {language === item.code && <Check size={17} />}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <Link href="/dashboard" className="navbar-app-btn">
          {t("openApp")}
        </Link>

        {/* Below 900px the original navbar hid its links and offered nothing
            in their place. This drawer is that missing navigation. */}
        <button
          type="button"
          className="navbar-burger"
          aria-label="Menu"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((value) => !value)}
        >
          {menuOpen ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      {menuOpen && (
        <div className="navbar-drawer">
          <Link href="/" onClick={() => setMenuOpen(false)}>
            {t("home")}
          </Link>
          <Link href="/features" onClick={() => setMenuOpen(false)}>
            {t("features")}
          </Link>
          <Link href="/solutions" onClick={() => setMenuOpen(false)}>
            {t("solutions")}
          </Link>
          <Link href="/how-it-works" onClick={() => setMenuOpen(false)}>
            {t("resources")}
          </Link>
          <Link href="/#about" onClick={() => setMenuOpen(false)}>
            {t("about")}
          </Link>
          <Link
            href="/dashboard"
            className="navbar-drawer-cta"
            onClick={() => setMenuOpen(false)}
          >
            {t("openApp")}
          </Link>
        </div>
      )}
    </header>
  );
};

export default Navbar;
