import React, { useState } from "react";
import { Container } from "react-bootstrap";
import { useHomeContent } from "../../lib/homeContent";
import { useBoundedCarousel } from "../hooks/useBoundedCarousel";


const StarRating: React.FC<{ rating: number }> = ({ rating }) => {
  const stars = [1, 2, 3, 4, 5];
  return (
    <div className="brand-card__stars" aria-label={`Rated ${rating} out of 5`}>
      {stars.map((star) => (
        <svg
          key={star}
          className={`brand-star ${star <= rating ? "brand-star--filled" : ""}`}
          viewBox="0 0 24 24"
          width="14"
          height="14"
          aria-hidden="true"
        >
          <path d="M12 2.5l2.9 6.02 6.6.73-4.86 4.5 1.28 6.55L12 16.9l-5.92 3.4 1.28-6.55L2.5 9.25l6.6-.73L12 2.5z" />
        </svg>
      ))}
    </div>
  );
};

const BrandLogo: React.FC<{ name: string; logo: string }> = ({ name, logo }) => {
  const [failed, setFailed] = useState(false);
  const showImage = logo && !failed;

  if (!showImage) {
    return (
      <span className="brand-card__logo brand-card__logo--text" aria-hidden="true">
        {name}
      </span>
    );
  }

  return (
    <img
      src={logo}
      alt={name}
      className="brand-card__logo"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
};

const BrandsShowcase: React.FC = () => {
  const { heading, subtitle, items } = useHomeContent().brands;
  const { trackRef, scrollPage, canPrev, canNext } = useBoundedCarousel<HTMLDivElement>(items.length);
  const hidden = !canPrev && !canNext ? "hidden" : undefined;
  if (!items.length) return null;

  return (
    <section className="brands-showcase" aria-label="Brands showcase">

      <Container>
          <div className="brands-showcase__header">
        <div className="brands-showcase__heading">
          <h2 className="brands-showcase__title">{heading}</h2>
          <p className="brands-showcase__subtitle">{subtitle}</p>
        </div>

        <div className="brands-showcase__controls">
          <button
            type="button"
            className="brands-showcase__nav-btn"
            onClick={() => scrollPage(-1)}
              disabled={!canPrev}
              style={{ visibility: hidden }}
            aria-label="Previous brands"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M15 6l-6 6 6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
          <button
            type="button"
            className="brands-showcase__nav-btn"
            onClick={() => scrollPage(1)}
              disabled={!canNext}
              style={{ visibility: hidden }}
            aria-label="Next brands"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M9 6l6 6-6 6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>

      <div className="brands-showcase__panel">
        <div className="brands-showcase__viewport">
          <div className="brands-showcase__track" ref={trackRef}>
            {items.map((brand) => (
              <div
                className="brand-card"
                key={brand.id}
              >
                <div className="brand-card__inner">
                  <div className="brand-card__logo-wrap">
                    <BrandLogo key={brand.logo} name={brand.name} logo={brand.logo} />
                  </div>
                  <p className="brand-card__name">{brand.name}</p>
                  {brand.rating > 0 && (
                  <div className="brand-card__rating">
                    <StarRating rating={brand.rating} />
                    <span className="brand-card__count">({brand.reviewCount})</span>
                  </div>
                  )}
                </div>
              </div>
          ))}
          </div>
        </div>
      </div>
      </Container>
    
    </section>
  );
};

export default BrandsShowcase;