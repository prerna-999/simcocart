"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Container, Row, Col } from "react-bootstrap";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { useHomeContent } from "../../lib/homeContent";
import { useBoundedCarousel } from "../hooks/useBoundedCarousel";


const Categories: React.FC = () => {
  const { heading, buttonLabel, items } = useHomeContent().categories;
  const { trackRef, scrollPage, canPrev, canNext } = useBoundedCarousel<HTMLDivElement>(items.length);
  const hidden = !canPrev && !canNext ? "hidden" : undefined;
  if (!items.length) return null;

  return (
    <section className="shop-cat-section">
      <Container>
        <Row className="shop-cat-header align-items-center">
          <Col>
            <h2 className="shop-cat-title">{heading}</h2>
          </Col>
          <Col xs="auto" className="shop-cat-nav-col">
            <button
              type="button"
              className="shop-cat-nav-btn"
              aria-label="Scroll left"
              onClick={() => scrollPage(-1)}
              disabled={!canPrev}
              style={{ visibility: hidden }}
            >
              <FaChevronLeft />
            </button>
            <button
              type="button"
              className="shop-cat-nav-btn"
              aria-label="Scroll right"
              onClick={() => scrollPage(1)}
              disabled={!canNext}
              style={{ visibility: hidden }}
            >
              <FaChevronRight />
            </button>
          </Col>
        </Row>

        <div className="shop-cat-track" ref={trackRef}>
          {items.map((cat) => (
            <div className="shop-cat-card" key={cat.id}>
              <p className="shop-cat-card__title">{cat.title}</p>

              <div className="shop-cat-card__media">
                {cat.image && <Image
                  unoptimized
                  src={cat.image}
                  alt={cat.title}
                  fill
                  sizes="(max-width: 576px) 45vw, (max-width: 1024px) 22vw, 15vw"
                  className="shop-cat-card__img"
                />}
              </div>

              <Link href={cat.link || "/category"} className="shop-now-btn text-decoration-none">
                <span>{buttonLabel}</span>
                <FaChevronRight className="shop-now-btn__icon" />
              </Link>
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
};

export default Categories;
