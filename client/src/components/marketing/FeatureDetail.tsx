"use client";

import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ChevronRight
} from "lucide-react";
import "./PageDetails.css";
import type { DetailPageData } from "./types";

const FeatureDetail = ({ data }: { data: DetailPageData }) => {
  if (!data) return null;

  return (
    <div className="detail-page">

      <section className="detail-hero">
        <div className="detail-container">

          <div className="detail-breadcrumb">
            <Link href="/">Home</Link>
            <ChevronRight size={15} />
            <Link href="/features">Features</Link>
            <ChevronRight size={15} />
            <span>{data.title}</span>
          </div>

          <div className="detail-hero-grid">

            <div className="detail-hero-content">
              <span className="detail-tag">
                ELECTIONSETU FEATURE
              </span>

              <h1>{data.title}</h1>

              <h2>{data.subtitle}</h2>

              <p>{data.description}</p>

              <Link href="/#demo" className="detail-primary-btn">
                Request a Demo
                <ArrowRight size={17} />
              </Link>
            </div>

            <div className="detail-visual">
              <div className="detail-visual-card">
                <div className="visual-top">
                  <span></span>
                  <span></span>
                  <span></span>
                </div>

                <div className="visual-content">
                  <div className="visual-icon">
                    <CheckCircle2 size={36} />
                  </div>

                  <h3>{data.title}</h3>

                  <p>ElectionSetu Workspace</p>

                  <div className="visual-lines">
                    <span></span>
                    <span></span>
                    <span></span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      <section className="detail-section">
        <div className="detail-container">

          <div className="detail-section-heading">
            <span>OVERVIEW</span>
            <h2>What you can do</h2>
            <p>
              Explore the main capabilities and workflow
              associated with this feature.
            </p>
          </div>

          <div className="detail-benefits">
            {data.benefits.map((benefit, index) => (
              <div className="detail-benefit-card" key={index}>
                <CheckCircle2 size={22} />
                <h3>{benefit}</h3>
              </div>
            ))}
          </div>

        </div>
      </section>

      <section className="detail-section detail-process-section">
        <div className="detail-container">

          <div className="detail-section-heading">
            <span>WORKFLOW</span>
            <h2>How it works</h2>
          </div>

          <div className="detail-steps">
            {data.steps.map((step, index) => (
              <div className="detail-step" key={index}>
                <span className="detail-step-number">
                  0{index + 1}
                </span>
                <h3>{step}</h3>
              </div>
            ))}
          </div>

        </div>
      </section>

      <section className="detail-cta">
        <div className="detail-container">
          <h2>Explore ElectionSetu</h2>
          <p>
            Contact our team to understand the platform
            and discuss your requirements.
          </p>

          <Link href="/#demo" className="detail-primary-btn">
            Request a Demo
            <ArrowRight size={17} />
          </Link>
        </div>
      </section>

    </div>
  );
};

export default FeatureDetail;
