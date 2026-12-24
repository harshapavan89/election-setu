"use client";

import React, { useState } from "react";
import { Plus, Minus } from "lucide-react";

import "./FAQ.css";

const faqData = [
  {
    question: "What is ElectionSetu?",
    answer:
      "ElectionSetu is a demonstration election management platform concept for organizing campaign information, teams, surveys and field activities."
  },
  {
    question: "Which types of elections are supported?",
    answer:
      "The demo includes sample workflows for Panchayat, Municipal, Zila Parishad, Assembly, Parliamentary and custom elections."
  },
  {
    question: "Can I manage my election team?",
    answer:
      "The platform concept includes team management, role assignments and work allocation features."
  },
  {
    question: "Does the platform support mobile devices?",
    answer:
      "Yes. The website interface is designed to be responsive on desktop, tablet and mobile devices."
  },
  {
    question: "Can I use the platform without internet?",
    answer:
      "Some offline workflows can be designed for local use. Actual offline functionality depends on the implemented application and synchronization system."
  },
  {
    question: "How can I request a demo?",
    answer:
      "Fill in the demo inquiry form with your name, mobile number, election level and location. The demonstration project will record your inquiry."
  },
  {
    question: "How is my information protected?",
    answer:
      "The production version should use authentication, access controls, secure transport and appropriate data protection practices."
  }
];

const FAQ = () => {

  const [activeIndex, setActiveIndex] = useState<number | null>(0);

  const toggleFAQ = (index: number) => {
    setActiveIndex(
      activeIndex === index ? null : index
    );
  };

  return (
    <section className="faq-section" id="faq">

      <div className="faq-container">

        <div className="faq-heading">

          <span>HAVE QUESTIONS?</span>

          <h2>
            Frequently Asked Questions
          </h2>

          <p>
            Find answers to common questions
            about our platform and services.
          </p>

        </div>

        <div className="faq-list">

          {faqData.map((faq, index) => (

            <div
              className={`faq-item ${
                activeIndex === index ? "active" : ""
              }`}
              key={index}
            >

              <button
                className="faq-question"
                onClick={() => toggleFAQ(index)}
                aria-expanded={activeIndex === index}
              >

                <span>{faq.question}</span>

                {activeIndex === index
                  ? <Minus size={20} />
                  : <Plus size={20} />
                }

              </button>

              {activeIndex === index && (

                <div className="faq-answer">
                  <p>{faq.answer}</p>
                </div>

              )}

            </div>

          ))}

        </div>

      </div>

    </section>
  );
};

export default FAQ;
