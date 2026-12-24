"use client";

import React, { useState } from "react";
import "./DemoForm.css";


const DemoForm = () => {
    const [isSubmitting, setIsSubmitting] = useState(false);
const [errorMessage, setErrorMessage] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    mobile: "",
    electionLevel: "Gram Panchayat",
    state: "Andhra Pradesh",
    district: "",
    message: ""
  });

  const [submitted, setSubmitted] = useState(false);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value
    }));
  };

 
const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
  e.preventDefault();

  setErrorMessage("");

  if (!/^[6-9]\d{9}$/.test(formData.mobile)) {
    setErrorMessage("Enter a valid 10-digit mobile number.");
    return;
  }

  setIsSubmitting(true);

  try {
    const response = await fetch(
      `${process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api"}/inquiries`,
      {
        method: "POST",

        headers: {
          "Content-Type": "application/json"
        },

        body: JSON.stringify(formData)
      }
    );

    const result = await response.json();

    if (!response.ok) {
      throw new Error(result.message || "Submission failed");
    }

    setSubmitted(true);

    console.log("MongoDB saved:", result.data);

  } catch (error) {

    console.error("Inquiry error:", error);

    setErrorMessage(
      error instanceof Error && error.message
        ? error.message
        : "Unable to connect to the server."
    );

  } finally {
    setIsSubmitting(false);
  }
};


  return (
    <div className="demo-form-card">

      {submitted ? (

        <div className="form-success">
          <h2>✓ Inquiry Submitted!</h2>
          <p>
            Your demo request has been recorded in this
            frontend demonstration.
          </p>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setFormData({
                name: "",
                mobile: "",
                electionLevel: "Gram Panchayat",
                state: "Andhra Pradesh",
                district: "",
                message: ""
              });
            }}
          >
            Submit Another Inquiry
          </button>
        </div>

      ) : (

        <form onSubmit={handleSubmit}>

          <div className="form-group">
            <label>Your Name *</label>

            <input
              type="text"
              name="name"
              placeholder="Candidate / Campaign Manager Name"
              value={formData.name}
              onChange={handleChange}
              required
            />
          </div>

          <div className="form-group">
            <label>Mobile Number *</label>

            <input
              type="tel"
              name="mobile"
              placeholder="+91 XXXXX XXXXX"
              value={formData.mobile}
              onChange={handleChange}
              maxLength={10}
              required
            />
          </div>

          <div className="form-group">
            <label>Election Level</label>

            <select
              name="electionLevel"
              value={formData.electionLevel}
              onChange={handleChange}
            >
              <option>Gram Panchayat</option>
              <option>Municipal</option>
              <option>Zila Parishad</option>
              <option>Assembly</option>
              <option>Parliamentary</option>
              <option>By-elections</option>
              <option>Internal Party Elections</option>
              <option>Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>State *</label>

            <select
              name="state"
              value={formData.state}
              onChange={handleChange}
              required
            >
              <option>Andhra Pradesh</option>
              <option>Telangana</option>
              <option>Karnataka</option>
              <option>Tamil Nadu</option>
              <option>Maharashtra</option>
              <option>Delhi</option>
              <option>Bihar</option>
              <option>Other</option>
            </select>
          </div>

          <div className="form-group">
            <label>District</label>

            <input
              type="text"
              name="district"
              placeholder="e.g. Bhimavaram"
              value={formData.district}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label>Message (optional)</label>

            <textarea
              name="message"
              placeholder="Tell us about your software demo requirements"
              value={formData.message}
              onChange={handleChange}
              maxLength={1000}
              rows={4}
            />

            <small className="character-count">
              {formData.message.length} / 1000
            </small>
          </div>

          {errorMessage && (
  <p className="form-error">
    {errorMessage}
  </p>
)}

<button
  type="submit"
  className="demo-submit-btn"
  disabled={isSubmitting}
>
  {isSubmitting
    ? "Submitting..."
    : "Submit Inquiry →"}
</button>
        </form>

      )}

    </div>
  );
};

export default DemoForm;
