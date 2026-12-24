"use client";

import { useState } from "react";
import { useLanguage } from "./LanguageCompat";

import {
  Image,
  Layers,
  Award,
  ChartColumn,
  MessageSquare,
  Users,
  Search,
  FileUp,
  ArrowRight,
  ArrowLeft
} from "lucide-react";

import { features } from "@/data/features";

import "./FeaturesSection.css";

const icons = [
  Image,
  Layers,
  Award,
  ChartColumn,
  MessageSquare,
  Users,
  Search,
  FileUp
];

const FeaturesSection = () => {
 const { t } = useLanguage();
  const [startIndex, setStartIndex] = useState(0);

  const visibleFeatures = Array.from(
    { length: 4 },
    (_, index) =>
      features[(startIndex + index) % features.length]
  );

  const nextSlide = () => {
    setStartIndex(
      (prev) => (prev + 1) % features.length
    );
  };

  const prevSlide = () => {
    setStartIndex(
      (prev) =>
        (prev - 1 + features.length) % features.length
    );
  };

  return (
    <section className="features-section" id="features">

      <div className="features-container">

        {/* SECTION HEADING */}

        <div className="features-heading">

          <div>
            <span className="platform-badge">
              <span className="green-dot"></span>
             <h2>{t("featuresHeading")}</h2>
            </span>

            <h2>
              {t("exploreFeatures")}
              <br />
              for a Winning Campaign
            </h2>
          </div>

          <p>
            From data to decision, our demonstration
            platform brings election management,
            teams and campaign operations together.
          </p>

          <a href="#all-features" className="explore-btn">
            Explore All Features
            <ArrowRight size={18}/>
          </a>

        </div>

        {/* FEATURE CARDS */}

        <div className="carousel-wrapper">

          <button
            className="carousel-arrow left-arrow"
            onClick={prevSlide}
            aria-label="Previous features"
          >
            <ArrowLeft size={22}/>
          </button>

          <div className="feature-cards">

            {visibleFeatures.map((feature, index) => {

              const Icon = icons[
                (feature.id - 1) % icons.length
              ];

              return (
                <article
                  className="feature-card"
                  key={feature.id}
                >

                  <div className="feature-card-top">

                    <div
                      className="feature-icon"
                      style={{
                        color: feature.color,
                        background: `${feature.color}15`
                      }}
                    >
                      <Icon size={25}/>
                    </div>

                    <span
                      className="feature-tag"
                      style={{
                        color: feature.color,
                        background: `${feature.color}12`
                      }}
                    >
                      {feature.tag}
                    </span>

                  </div>

                  <h3>{feature.title}</h3>

                  <p>{feature.description}</p>

                  <a
                    href="#contact"
                    className="feature-link"
                    style={{ color: feature.color }}
                  >
                    Explore <ArrowRight size={15}/>
                  </a>

                  <div
                    className="feature-bottom-line"
                    style={{ background: feature.color }}
                  ></div>

                </article>
              );
            })}

          </div>

          <button
            className="carousel-arrow right-arrow"
            onClick={nextSlide}
            aria-label="Next features"
          >
            <ArrowRight size={22}/>
          </button>

        </div>

        {/* BOTTOM INFORMATION */}

        <div className="features-info">

          <div className="info-message">
            <span className="bulb">💡</span>

            <p>
              <strong>
                No complex software needed —
              </strong>
              {" "}Explore the demonstration platform
              through a simple, mobile-friendly interface.
            </p>
          </div>

          <div className="info-badges">
            <span>🛡️ Demo Environment</span>
            <span>⚡ Fast & Easy</span>
            <span>📱 Smartphone Ready</span>
          </div>

        </div>

      </div>

    </section>
  );
};

export default FeaturesSection;
