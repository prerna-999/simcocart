import React, { useState } from "react";
import { Container } from "react-bootstrap";
import { useHomeContent } from "../../lib/homeContent";
import { useBoundedCarousel } from "../hooks/useBoundedCarousel";


const GiftIllustration: React.FC = () => (
  <div className="offer-card__illustration" aria-hidden="true">
    <svg viewBox="0 0 120 120" width="100%" height="100%">
      <circle cx="60" cy="60" r="52" fill="var(--bg-2)" opacity="0.6" />
      <g transform="translate(24 30)">
        <rect x="4" y="26" width="60" height="40" rx="4" fill="var(--color-4)" />
        <rect x="4" y="26" width="60" height="14" fill="var(--primary-color)" />
        <rect x="30" y="26" width="8" height="40" fill="var(--color-white)" opacity="0.85" />
        <path
          d="M34 26c-10-2-16-10-10-16 5-4 12 2 14 10 2-8 9-14 14-10 6 6 0 14-10 16"
          fill="none"
          stroke="var(--color-3)"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    </svg>
  </div>
);

const CopyCodeButton: React.FC<{ code: string; label: string }> = ({ code, label }) => {
  const [result, setResult] = useState("");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setResult("Copied!");
    } catch {
      setResult("Copy failed. Select the code.");
    }
    window.setTimeout(() => setResult(""), 2500);
  };

  return (
    <button type="button" className="offer-card__copy-btn" onClick={handleCopy}>
      <span role="status">{result || label}</span>
    </button>
  );
};

const BankWalletOffers: React.FC = () => {
  const { heading, copyLabel, items } = useHomeContent().offers;
  const { trackRef, scrollPage, canPrev, canNext } = useBoundedCarousel<HTMLDivElement>(items.length);
  const hidden = !canPrev && !canNext ? "hidden" : undefined;
  if (!items.length) return null;

  return (
    <section className="offers-showcase" aria-label="Bank and wallet offers">
      <Container>
          <div className="offers-showcase__header">
        <h2 className="offers-showcase__title">{heading}</h2>

        <div className="offers-showcase__controls">
          <button
            type="button"
            className="offers-showcase__nav-btn"
            onClick={() => scrollPage(-1)}
              disabled={!canPrev}
              style={{ visibility: hidden }}
            aria-label="Previous offers"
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
            className="offers-showcase__nav-btn"
            onClick={() => scrollPage(1)}
              disabled={!canNext}
              style={{ visibility: hidden }}
            aria-label="Next offers"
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

      <div className="offers-showcase__viewport">
        <div className="offers-showcase__track" ref={trackRef}>
          {items.map((offer) => (
            <div
              className="offer-card-wrap"
              key={offer.id}
            >
              <div className="offer-card">
                <div className="offer-card__top">
                  <p className="offer-card__discount">{offer.discount}</p>
                  <p className="offer-card__condition">{offer.condition}</p>
                  <p className="offer-card__validity">{offer.validity}</p>
                  <GiftIllustration />
                </div>
                <div className={`offer-card__footer offer-card__footer--${offer.gradient}`}>
                  <span className="offer-card__code">
                    Code : <strong>{offer.code}</strong>
                  </span>
                  <CopyCodeButton label={copyLabel} code={offer.code} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      </Container>

    </section>
  );
};

export default BankWalletOffers;