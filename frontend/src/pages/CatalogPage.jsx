
import { Link } from "react-router-dom";
import "./PageDetails.css";

const CatalogPage = ({ title, description, items }) => {
  return (
    <div className="detail-page">

      <section className="detail-hero">
        <div className="detail-container">

          <div className="detail-section-heading">
            <span>ELECTIONSETU</span>
            <h1>{title}</h1>
            <p>{description}</p>
          </div>

          <div className="detail-benefits">

            {items.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="detail-benefit-card catalog-card"
              >
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.description}</p>
                  <span className="catalog-link">
                    Explore page →
                  </span>
                </div>
              </Link>
            ))}

          </div>

        </div>
      </section>

    </div>
  );
};

export default CatalogPage;
