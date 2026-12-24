"use client";

import { ArrowRight, Play, Target, Users, ChartNoAxesCombined } from "lucide-react";
import "./Hero.css";
import { useLanguage } from "./LanguageCompat";
const Hero = () => {
  const { t } = useLanguage();

  return (
    <section className="hero-section" id="home">

      <div className="hero-container">

        <div className="hero-content">

          <span className="hero-tag">
            {t("heroTag")}
          </span>

          <h1>
            From <span className="orange">Booth</span>
            <br />
            to <span className="green">Bharat</span>
          </h1>

          <p>
            {t("heroDescription")}
          </p>

          <div className="hero-benefits">

            <div>
              <Target />
              <strong>Plan<br />Better</strong>
            </div>

            <div>
              <Users />
              <strong>Organize<br />Smarter</strong>
            </div>

            <div>
              <ChartNoAxesCombined />
              <strong>Win<br />Together</strong>
            </div>

          </div>

          <div className="hero-actions">

            <a href="#contact" className="start-btn">
              Start Now <ArrowRight size={18} />
            </a>

            <a href="#demo" className="watch-btn">
              <Play size={17} /> Watch Demo
            </a>

          </div>

        </div>

        <div className="hero-image">
         <img
  src="/elections.png"
  alt="Election management dashboard"
  className="hero-image"
/>
        </div>

      </div>

    </section>
  );
};

export default Hero;
