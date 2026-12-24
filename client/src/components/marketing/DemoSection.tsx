"use client";

import React from "react";
import DemoForm from "./DemoForm";
import {
  Search,
  Users,
  FileText,
  Image,
  ShieldCheck,
  CheckCircle
} from "lucide-react";

import "./DemoSection.css";

const demoBenefits = [
  {
    icon: Search,
    title: "Voter search in seconds",
    description:
      "Search sample voter records by name, father's name, house or family."
  },
  {
    icon: Users,
    title: "Your team, your control",
    description:
      "Manage managers, team members and their assigned work areas."
  },
  {
    icon: FileText,
    title: "Voter slips & sample documents",
    description:
      "Create sample digital slips and downloadable documents."
  },
  {
    icon: Image,
    title: "AI posters in minutes",
    description:
      "Create promotional graphics using customizable templates."
  }
];

const DemoSection = () => {
  return (
    <section id="demo" className="demo-section">

      <div className="demo-container">

        {/* LEFT CONTENT */}
        <div className="demo-left">

          <span className="demo-label">
            FREE DEMO
          </span>

          <h2>
            Get ElectionSetu for Your Election
          </h2>

          <p className="demo-description">
            Send us your details — our team will reach
            out with plans, pricing and a live demo
            tailored to your requirements.
          </p>

          <div className="demo-benefits">

            {demoBenefits.map((item, index) => {

              const Icon = item.icon;

              return (
                <div className="demo-benefit" key={index}>

                  <div className="demo-benefit-icon">
                    <Icon size={22} />
                  </div>

                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.description}</p>
                  </div>

                </div>
              );

            })}

          </div>

          <div className="demo-trust">

            <span>
              <CheckCircle size={15} />
              Works without internet
            </span>

            <span>
              <ShieldCheck size={15} />
              Data security
            </span>

            <span>
              ✓ Hindi · Telugu · English
            </span>

          </div>

        </div>

        {/* RIGHT FORM */}
        <div className="demo-right">
          <DemoForm />
        </div>

      </div>

    </section>
  );
};

export default DemoSection;
