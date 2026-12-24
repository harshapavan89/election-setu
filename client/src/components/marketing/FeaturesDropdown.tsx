"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

import { navigationFeatures } from "@/data/features";
import "./FeaturesDropdown.css";

const FeaturesDropdown = () => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div
      className="nav-dropdown"
      onMouseEnter={() => setIsOpen(true)}
      onMouseLeave={() => setIsOpen(false)}
    >

      <button
        className="nav-dropdown-trigger"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
      >
        Features

        <ChevronDown
          size={15}
          className={
            isOpen
              ? "dropdown-arrow active"
              : "dropdown-arrow"
          }
        />
      </button>

      {isOpen && (
        <div className="nav-dropdown-menu">

          <div className="nav-dropdown-list">

            {navigationFeatures.map((item) => (
              <Link
                key={item.id}
                href={item.path}
                className="nav-dropdown-item"
                onClick={() => setIsOpen(false)}
              >

                <div className="nav-dropdown-icon">
                  {item.icon}
                </div>

                <div className="nav-dropdown-content">
                  <h4>{item.title}</h4>
                  <p>{item.description}</p>
                </div>

              </Link>
            ))}

          </div>

          <Link
            href="/features"
            className="nav-dropdown-footer"
            onClick={() => setIsOpen(false)}
          >
            View all features →
          </Link>

        </div>
      )}

    </div>
  );
};

export default FeaturesDropdown;
