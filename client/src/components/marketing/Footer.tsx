"use client";

import React from "react";

import {
  Mail,
  Phone,
  MapPin,
  ArrowRight
} from "lucide-react";

import {
  FaFacebookF,
  FaInstagram,
  FaYoutube,
  FaLinkedinIn
} from "react-icons/fa";

import "./Footer.css";


const Footer = () => {

  return (
    <footer className="website-footer">

      <div className="footer-container">

        {/* BRAND */}

        <div className="footer-brand">

          <h2 className="footer-logo">
            Election<span>Setu</span>
          </h2>

          <p>
            Your election management technology partner.
            Organize teams, manage campaign information
            and simplify election workflows.
          </p>

          <div className="footer-socials">

  <a href="#" aria-label="Facebook">
    <FaFacebookF />
  </a>

  <a href="#" aria-label="Instagram">
    <FaInstagram />
  </a>

  <a href="#" aria-label="YouTube">
    <FaYoutube />
  </a>

  <a href="#" aria-label="LinkedIn">
    <FaLinkedinIn />
  </a>

</div>

        </div>

        {/* QUICK LINKS */}

        <div className="footer-column">

          <h3>Quick Links</h3>

          <a href="#top">Home</a>
          <a href="#updates">Updates</a>
          <a href="#features">Features</a>
          <a href="#demo">About / Demo</a>
          <a href="#faq">FAQs</a>

        </div>

        {/* FEATURES */}

        <div className="footer-column">

          <h3>Our Platform</h3>

          <a href="#features">Election Management</a>
          <a href="#features">Team Management</a>
          <a href="#features">Survey & Insights</a>
          <a href="#features">Communication Hub</a>
          <a href="#features">Voter Search Demo</a>

        </div>

        {/* CONTACT */}

        <div className="footer-column footer-contact">

          <h3>Contact Us</h3>

          <p>
            <Mail size={17} />
            <span>support@example.com</span>
          </p>

          <p>
            <Phone size={17} />
            <span>+91 98765 43210</span>
          </p>

          <p>
            <MapPin size={17} />
            <span>India</span>
          </p>

          <a href="#demo" className="footer-demo-link">
            Request a Demo
            <ArrowRight size={16} />
          </a>

        </div>

      </div>

      <div className="footer-bottom">

        <p>
          © {new Date().getFullYear()} ElectionSetu.
          Demo clone project. All rights reserved.
        </p>

        <div>
          <a href="#top">Privacy Policy</a>
          <a href="#top">Terms & Conditions</a>
        </div>

      </div>

    </footer>
  );
};

export default Footer;
