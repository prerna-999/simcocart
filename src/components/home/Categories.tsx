"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Container, Row, Col } from "react-bootstrap";
import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import { fill, useHomeContent } from "../../lib/homeContent";
import { useAutoCarousel } from "../hooks/useAutoCarousel";


const Categories: React.FC = () => {
  const { heading, buttonLabel, items } = useHomeContent().categories;
  const list = fill(items);
  const { trackRef, step } = useAutoCarousel<HTMLDivElement>(list.length);
  if (!list.length) return null;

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
              onClick={() => step(-1)}
            >
              <FaChevronLeft />
            </button>
            <button
              type="button"
              className="shop-cat-nav-btn"
              aria-label="Scroll right"
              onClick={() => step(1)}
            >
              <FaChevronRight />
            </button>
          </Col>
        </Row>

        <div className="shop-cat-track" ref={trackRef}>
          {[0, 1, 2].flatMap((copy) => list.map((cat, i) => (
            <div className="shop-cat-card" key={`${copy}-${i}`} aria-hidden={copy !== 1}>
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

              <Link href={cat.link || "/category"} className="shop-now-btn text-decoration-none" tabIndex={copy === 1 ? 0 : -1}>
                <span>{buttonLabel}</span>
                <FaChevronRight className="shop-now-btn__icon" />
              </Link>
            </div>
          )))}
        </div>
      </Container>
    </section>
  );
};

export default Categories;
