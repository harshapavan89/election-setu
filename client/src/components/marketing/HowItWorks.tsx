"use client";

import Link from "next/link";
import {
  ArrowRight,
  Database,
  Users,
  Search,
  BarChart3
} from "lucide-react";
import "./PageDetails.css";

const workflow = [
  {
    icon: Database,
    title: "Organize Information",
    description:
      "Set up and organize the election information required for your workspace."
  },
  {
    icon: Users,
    title: "Coordinate Your Team",
    description:
      "Coordinate administrative activities with the appropriate team members."
  },
  {
    icon: Search,
    title: "Review Records",
    description:
      "Use available search and record-management features."
  },
  {
    icon: BarChart3,
    title: "Review Progress",
    description:
      "Review available activity information and reports."
  }
];

const HowItWorks = () => {
  return (
    <div className="detail-page">

      <section className="detail-hero">
        <div className="detail-container">

          <div className="detail-breadcrumb">
            <Link href="/">Home</Link>
            <span>›</span>
            <span>How It Works</span>
          </div>

          <div className="detail-section-heading">
            <span>OUR WORKFLOW</span>
            <h1>How ElectionSetu Works</h1>
            <p>
              Understand the basic workflow for organizing
              election-related information in one place.
            </p>
          </div>

          <div className="detail-steps">
            {workflow.map((item, index) => {
              const Icon = item.icon;

              return (
                <div className="detail-step" key={index}>
                  <Icon
                    size={30}
                    color="var(--primary-color, #2563eb)"
                  />
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                </div>
              );
            })}
          </div>

          <div style={{ textAlign: "center" }}>
            <Link href="/#demo" className="detail-primary-btn">
              Request a Demo
              <ArrowRight size={17} />
            </Link>
          </div>

        </div>
      </section>

    </div>
  );
};

export default HowItWorks;
