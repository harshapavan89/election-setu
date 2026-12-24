"use client";

import React from "react";
import {
  Zap,
  ShieldCheck,
  CheckCircle,
  PhoneCall,
  Trophy
} from "lucide-react";

import "./CampaignCTA.css";

const benefits = [
  {
    title: "100% Offline Capability",
    description:
      "Works seamlessly in remote villages with zero network connectivity."
  },
  {
    title: "AES Encryption",
    description:
      "Designed to protect campaign information and maintain confidentiality."
  },
  {
    title: "24/7 Polling War Room Support",
    description:
      "Dedicated phone and field support for campaign teams."
  }
];

const CampaignCTA = () => {

  const handleBookDemo = () => {
    document.getElementById("demo")?.scrollIntoView({
      behavior: "smooth"
    });
  };

  return (
    <section className="campaign-cta-section">

      <div className="campaign-cta-container">

        {/* LEFT CONTENT */}

        <div className="campaign-cta-left">

          <span className="campaign-cta-badge">
            <Zap size={15} />
            GET A LIVE DEMO
          </span>

          <h2>
            Ready to Transform Your Election
            Campaign Strategy?
          </h2>

          <p>
            Connect with our election technology experts
            and discover how ElectionSetu streamlines
            booth management, voter list analytics,
            and ground team coordination.
          </p>

          <button
            className="campaign-cta-button"
            onClick={handleBookDemo}
          >
            Book Free Live Demo
            <span>→</span>
          </button>

        </div>

        {/* RIGHT CONTENT */}

        <div className="campaign-benefits-card">

          <h3>
            <Trophy size={20} />
            Why Leading Campaigns Choose Us
          </h3>

          <div className="campaign-benefits-list">

            {benefits.map((benefit, index) => (

              <div
                className="campaign-benefit"
                key={index}
              >

                <CheckCircle
                  size={18}
                  className="campaign-check"
                />

                <div>
                  <h4>{benefit.title}</h4>
                  <p>{benefit.description}</p>
                </div>

              </div>

            ))}

          </div>

        </div>

      </div>

    </section>
  );
};

export default CampaignCTA;
