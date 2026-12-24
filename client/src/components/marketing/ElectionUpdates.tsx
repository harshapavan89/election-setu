"use client";

import { elections } from "@/data/elections";
import { CheckCircle2, Clock, CircleDot, ArrowRight } from "lucide-react";
import "./ElectionUpdates.css";

const ElectionUpdates = () => {
  return (
    <section className="updates-section" id="updates">

      <div className="updates-container">

        <div className="updates-content">

          <span className="live-label">
            Elections 2026 • Live
          </span>

          <h2>
            Proven in Rajasthan. Live in
            <span className="orange"> Andhra Pradesh</span>,
            <span className="green"> Bihar</span> next.
          </h2>

          <p>
            Same platform, in your language —
            administrative records, teams and
            sample documents ready for demonstration.
          </p>

          <div className="updates-buttons">
            <a href="#contact">
              AP Election 2026 <ArrowRight size={16}/>
            </a>

            <a href="#contact">
              Book a free demo
            </a>
          </div>

        </div>

        <div className="election-cards">

          {elections.map((election) => {

            const Icon =
              election.status === "Done"
                ? CheckCircle2
                : election.status === "Live now"
                ? CircleDot
                : Clock;

            return (
              <div
                className={`election-card ${
                  election.status === "Live now"
                    ? "active-card"
                    : ""
                }`}
                key={election.id}
              >

                <div className="status">
                  <Icon size={18}/>

                  <span>{election.status}</span>
                </div>

                <h3>{election.state}</h3>

                <p>{election.description}</p>

              </div>
            );
          })}

        </div>

      </div>

    </section>
  );
};

export default ElectionUpdates;
