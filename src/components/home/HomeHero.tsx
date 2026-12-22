"use client";

import Image from "next/image";
import Link from "next/link";
import { useBoundedSlider } from "../hooks/useBoundedSlider";

interface CarouselSlide {
  id: string;
  src: string;
  alt: string;
  href: string;
}

const heroSlides: CarouselSlide[] = [
  { id: "1", src: "/assets/img/all-images/home/banner1.png", alt: "Home essentials, up to 50% off", href: "/category/home-essentials" },
  { id: "2", src: "/assets/img/all-images/home/banner2.png", alt: "Everyday essentials and groceries", href: "/category/groceries" },
  { id: "3", src: "/assets/img/all-images/home/banner3.png", alt: "Trending fashion", href: "/category" },
];

// Mobile/tablet 
const mobileHeroSlides: CarouselSlide[] = [
  { id: "1", src: "/assets/img/all-images/home/tablet-banner-1.png", alt: "Smartphone offers", href: "/mobiles" },
  { id: "2", src: "/assets/img/all-images/home/tablet-banner-2.png", alt: "Summer collection", href: "/category" },
  { id: "3", src: "/assets/img/all-images/home/tablet-banner-3.png", alt: "Grocery sale", href: "/category/groceries" },
  { id: "4", src: "/assets/img/all-images/home/tablet-banner-4.png", alt: "Beauty and makeup", href: "/category/beauty-wellness" },
];

interface HomeHeroProps {
  slides?: CarouselSlide[];
  mobileSlides?: CarouselSlide[];
  autoPlayInterval?: number;
}

function HomeHero({
  slides = heroSlides,
  mobileSlides = mobileHeroSlides,
  autoPlayInterval = 5000,
}: HomeHeroProps) {
  // 790px: keep in step with the .hero-slider-mobile breakpoint in home.css.
  const desktop = useBoundedSlider(slides.length, autoPlayInterval, "(min-width: 791px)");
  const mobile = useBoundedSlider(mobileSlides.length, autoPlayInterval, "(max-width: 790px)");

  return (
    <>
      <section
        className="hero-slider"
        aria-roledescription="carousel"
        aria-label="Featured highlights"
        {...desktop.region}
      >
        <div className="hero-slider__track" {...desktop.track}>
          {slides.map((slide, index) => (
            <div
              key={slide.id}
              className="hero-slider__slide"
              aria-hidden={index !== desktop.index}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length}`}
            >
              <Link href={slide.href} tabIndex={index === desktop.index ? 0 : -1}>
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={index === 0}
                sizes="100vw"
                className="hero-slider__image"
              />
              </Link>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="hero-slider__arrow hero-slider__arrow--prev"
          onClick={() => desktop.goTo(desktop.index - 1)}
          disabled={desktop.atStart}
          aria-label="Previous slide"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          className="hero-slider__arrow hero-slider__arrow--next"
          onClick={() => desktop.goTo(desktop.index + 1)}
          disabled={desktop.atEnd}
          aria-label="Next slide"
        >
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="hero-slider__dots" role="tablist" aria-label="Choose slide">
          {slides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={index === desktop.index}
              aria-label={`Go to slide ${index + 1}`}
              className={`hero-slider__dot${index === desktop.index ? " hero-slider__dot--active" : ""}`}
              onClick={() => desktop.goTo(index)}
            />
          ))}
        </div>
      </section>

      <section
        className="hero-slider-mobile"
        {...mobile.region}
        aria-roledescription="carousel"
        aria-label="Featured highlights"
      >
        <div className="hero-slider-mobile__track" {...mobile.track}>
          {mobileSlides.map((slide, index) => (
            <div
              key={slide.id}
              className="hero-slider-mobile__slide"
              aria-hidden={index !== mobile.index}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} of ${mobileSlides.length}`}
            >
              <Link href={slide.href} tabIndex={index === mobile.index ? 0 : -1}>
              <Image
                src={slide.src}
                alt={slide.alt}
                fill
                priority={index === 0}
                sizes="100vw"
                className="hero-slider-mobile__image"
              />
              </Link>
            </div>
          ))}
        </div>

        <button
          type="button"
          className="hero-slider-mobile__arrow hero-slider-mobile__arrow--prev"
          onClick={() => mobile.goTo(mobile.index - 1)}
          aria-label="Previous slide"
          disabled={mobile.atStart}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <button
          type="button"
          className="hero-slider-mobile__arrow hero-slider-mobile__arrow--next"
          onClick={() => mobile.goTo(mobile.index + 1)}
          aria-label="Next slide"
          disabled={mobile.atEnd}
        >
          <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
            <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>

        <div className="hero-slider-mobile__dots" role="tablist" aria-label="Choose slide">
          {mobileSlides.map((slide, index) => (
            <button
              key={slide.id}
              type="button"
              role="tab"
              aria-selected={index === mobile.index}
              aria-label={`Go to slide ${index + 1}`}
              className={`hero-slider-mobile__dot${index === mobile.index ? " hero-slider-mobile__dot--active" : ""}`}
              onClick={() => mobile.goTo(index)}
            />
          ))}
        </div>
      </section>
    </>
  );
}

export default HomeHero;