"use client";

import React from "react";
import {
  FileUp,
  Sun,
  Users,
  Target,
  Trophy,
  Lightbulb,
  ShieldCheck,
  Zap,
  Smartphone
} from "lucide-react";

import "./WorkflowSection.css";

const workflowSteps = [
  {
    step: "STEP 01",
    badge: "In 10 Seconds",
    title: "Upload Official PDF",
    description:
      "Upload official voter roll PDF in any language or format.",
    icon: FileUp,
    color: "#ed484e",
    bg: "#ffe5e6"
  },
  {
    step: "STEP 02",
    badge: "Auto Extract",
    title: "Auto-extract & Clean",
    description:
      "Automatically organizes database ward-wise, area-wise and family-wise.",
    icon: Sun,
    color: "#159f58",
    bg: "#dcfbea"
  },
  {
    step: "STEP 03",
    badge: "Team Setup",
    title: "Assign Ward Teams",
    description:
      "Assign workers and team members to their respective wards securely.",
    icon: Users,
    color: "#2869dc",
    bg: "#e1edff"
  },
  {
    step: "STEP 04",
    badge: "Door to Door",
    title: "Search & Sentiment Tag",
    description:
      "Organize fictional demonstration records with survey and support status.",
    icon: Target,
    color: "#9638dc",
    bg: "#f1e4ff"
  },
  {
    step: "STEP 05",
    badge: "100% Offline",
    title: "Win Polling Day",
    description:
      "Demonstrate voter search, live activity tracking and digital voter slips.",
    icon: Trophy,
    color: "#ed7015",
    bg: "#fff0d9"
  }
];

const WorkflowSection = () => {
  return (
    <section className="workflow-section">

      <div className="workflow-container">

        {/* Heading */}
        <div className="workflow-heading">

          <span className="workflow-label">
            <span>✓</span>
            SIMPLE & EFFICIENT | 5-STEP WORKFLOW
          </span>

          <h2>
            Easy to Start — From PDF to Victory
          </h2>

          <p>
            Five simple steps from official voter list PDF
            to managing your complete election campaign.
          </p>

        </div>

        {/* Workflow Cards */}
        <div className="workflow-grid">

          {workflowSteps.map((item) => {

            const Icon = item.icon;

            return (
              <div
                className="workflow-card"
                key={item.step}
              >

                <div className="workflow-card-top">

                  <span
                    className="step-number"
                    style={{ background: item.color }}
                  >
                    {item.step}
                  </span>

                  <span
                    className="step-badge"
                    style={{
                      background: item.bg,
                      color: item.color
                    }}
                  >
                    {item.badge}
                  </span>

                </div>

                <div
                  className="workflow-icon"
                  style={{
                    background: item.bg,
                    color: item.color
                  }}
                >
                  <Icon size={27} strokeWidth={2.2} />
                </div>

                <h3>{item.title}</h3>

                <p>{item.description}</p>

                <div
                  className="workflow-bottom-line"
                  style={{ background: item.color }}
                />

              </div>
            );

          })}

        </div>

        {/* Bottom Information Bar */}
        <div className="workflow-info">

          <div className="workflow-info-text">

            <div className="workflow-bulb">
              <Lightbulb size={25} />
            </div>

            <p>
              <strong>
                No computer or complex software needed —
              </strong>
              {" "}
              Any campaign worker can operate the entire
              demonstration system from a smartphone.
            </p>

          </div>

          <div className="workflow-benefits">

            <span className="secure">
              <ShieldCheck size={16} />
              100% Secure
            </span>

            <span className="fast">
              <Zap size={16} />
              Fast & Easy
            </span>

            <span className="mobile">
              <Smartphone size={16} />
              Smartphone Ready
            </span>

          </div>

        </div>

      </div>

    </section>
  );
};

export default WorkflowSection;
