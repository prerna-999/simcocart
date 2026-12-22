"use client";

import React from "react";
import Link from "next/link";
import { Container, Row, Col } from "react-bootstrap";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { useHomeContent } from "../../lib/homeContent";
import { useBoundedCarousel } from "../hooks/useBoundedCarousel";


const Categories: React.FC = () => {
  const { heading, items } = useHomeContent().categories;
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
            <Link href={cat.link || "/category"} className="home-category-item" key={cat.id}>
              <span className="home-category-media" aria-hidden="true">
                {cat.title.charAt(0)}
                {cat.image && <img src={cat.image} alt="" className="home-category-photo" />}
              </span>
              <span className="home-category-name">{cat.title}</span>
            </Link>
          ))}
        </div>
      </Container>
    </section>
  );
};

export default Categories;
