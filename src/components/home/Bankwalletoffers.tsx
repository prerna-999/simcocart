import React, { useState } from "react";
import { Container } from "react-bootstrap";
import { fill, useHomeContent } from "../../lib/homeContent";
import { useAutoCarousel } from "../hooks/useAutoCarousel";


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

const CopyCodeButton: React.FC<{ code: string; label: string; tabIndex: number }> = ({ code, label, tabIndex }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
    } catch {
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <button type="button" className="offer-card__copy-btn" onClick={handleCopy} tabIndex={tabIndex}>
      {copied ? "copied!" : label}
    </button>
  );
};

const BankWalletOffers: React.FC = () => {
  const { heading, copyLabel, items } = useHomeContent().offers;
  const list = fill(items);
  const { trackRef, step } = useAutoCarousel<HTMLDivElement>(list.length);
  if (!list.length) return null;

  return (
    <section className="offers-showcase" aria-label="Bank and wallet offers">
      <Container>
          <div className="offers-showcase__header">
        <h2 className="offers-showcase__title">{heading}</h2>

        <div className="offers-showcase__controls">
          <button
            type="button"
            className="offers-showcase__nav-btn"
            onClick={() => step(-1)}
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
            onClick={() => step(1)}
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
          {[0, 1, 2].flatMap((copy) => list.map((offer, i) => (
            <div
              className="offer-card-wrap"
              key={`${copy}-${i}`}
                aria-hidden={copy !== 1}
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
                  <CopyCodeButton label={copyLabel} code={offer.code} tabIndex={copy === 1 ? 0 : -1} />
                </div>
              </div>
            </div>
          )))}
        </div>
      </div>
      </Container>

    </section>
  );
};

export default BankWalletOffers;