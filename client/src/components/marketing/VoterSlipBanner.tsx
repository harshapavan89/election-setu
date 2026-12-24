"use client";

import "./VoterSlipBanner.css";

const VoterSlipBanner = () => {
  return (
    <section className="slip-section">

      <div className="slip-banner">

        {/* LEFT CONTENT */}

        <div className="slip-content">

          <span className="slip-badge">
            ⚡ All ready in 10 minutes | No designer, no printing press
          </span>

          <h2>
            Voter slips in <span>5 minutes</span>,
            ballot paper in <span>10 seconds</span>
          </h2>

          <p>
            Upload a sample voter-list PDF and preview
            fictional voter slip layouts and ballot
            paper designs. Manage your demonstration
            documents easily.
          </p>

          <div className="slip-benefits">

            <div>
              <strong>5 min</strong>
              <small>Sample voter slips</small>
            </div>

            <div>
              <strong>10 sec</strong>
              <small>Sample ballot paper</small>
            </div>

            <div>
              <strong>Mobile</strong>
              <small>Friendly interface</small>
            </div>

          </div>

          <a href="#contact" className="slip-btn">
            Explore Sample Designs →
          </a>

        </div>

        {/* RIGHT PAPER MOCKUPS */}

        <div className="slip-visual">

          <div className="paper paper-one">
            <span>VOTER SLIP</span>
            <hr />
            <p>Name: Sample Voter</p>
            <p>Ward: 04</p>
            <p>Booth: 012</p>
            <p>Serial: 00125</p>
          </div>

          <div className="paper paper-two">
            <span>BALLOT PAPER</span>
            <hr />

            <div className="ballot-row">
              <span>Sample A</span>
              <b>○</b>
            </div>

            <div className="ballot-row">
              <span>Sample B</span>
              <b>○</b>
            </div>

            <div className="ballot-row">
              <span>Sample C</span>
              <b>○</b>
            </div>

            <div className="ballot-row">
              <span>Sample D</span>
              <b>○</b>
            </div>
          </div>

          <div className="paper paper-three">
            <span>DEMO REPORT</span>
            <hr />
            <h3>Sample</h3>
            <p>Ward summary</p>
            <p>Booth details</p>
            <p>Demo records</p>
          </div>

        </div>

      </div>

    </section>
  );
};

export default VoterSlipBanner;
