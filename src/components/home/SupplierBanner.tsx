import Link from "next/link";
import React from "react";
import { Container } from "react-bootstrap";

interface Feature {
  id: number;
  label: string;
}

const features: Feature[] = [
  { id: 1, label: "Grow your business 10x" },
  { id: 2, label: "Enjoy 100% Profit" },
  { id: 3, label: "Easy seller onboarding" },
];

const SupplierBanner: React.FC = () => {
  return (
    <section className="supplier-section">
      <Container>
        <div className="supplier-banner-inner">
            <div className="supplier-content">
          <h2 className="supplier-heading">Register as a Simcocart Supplier</h2>
          <p className="supplier-subheading">
            Sell your products to crores of customers at 0% commission
          </p>

          <div className="supplier-feature-list">
            {features.map((feature, index) => (
              <React.Fragment key={feature.id}>
                <div className="supplier-feature-item">
                  <span className="supplier-check-icon">
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 14 14"
                      fill="none"
                      xmlns="http://www.w3.org/2000/svg"
                    >
                      <path
                        d="M11.6667 3.5L5.25 9.91667L2.33334 7"
                        stroke="white"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span className="supplier-feature-label">{feature.label}</span>
                </div>
                {index !== features.length - 1 && (
                  <span className="supplier-divider" aria-hidden="true" />
                )}
              </React.Fragment>
            ))}
          </div>

          <Link href="/sell" className="cta-button d-inline-block text-decoration-none">
            Sign Up Now
          </Link>
        </div>
        </div>
        
      </Container>
    </section>
  );
};

export default SupplierBanner;