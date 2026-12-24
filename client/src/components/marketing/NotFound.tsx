"use client";

import Link from "next/link";
import "./PageDetails.css";

const NotFound = () => {
  return (
    <section className="detail-section">
      <div className="detail-container detail-section-heading">
        <h1>404</h1>
        <h2>Page Not Found</h2>
        <p>The page you are looking for does not exist.</p>

        <Link href="/" className="detail-primary-btn">
          Back to Home
        </Link>
      </div>
    </section>
  );
};

export default NotFound;
