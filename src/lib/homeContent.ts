import { useSyncExternalStore } from "react";

export interface Category { id: number; title: string; image: string; link?: string }
export interface Offer {
  id: number; discount: string; condition: string; validity: string; code: string;
  gradient: "warm" | "blue" | "red" | "sky";
}
export interface Brand { id: number; name: string; logo: string; rating: number; reviewCount: number }

export interface HomeContent {
  categories: { heading: string; buttonLabel: string; items: Category[] };
  offers: { heading: string; copyLabel: string; items: Offer[] };
  brands: { heading: string; subtitle: string; items: Brand[] };
}

export const DEFAULT_CONTENT: HomeContent = {
  categories: { heading: "Shop by Categories", buttonLabel: "Shop Now", items: [
  { id: 1, title: "Men Clothing", image: "/assets/img/all-images/home/categories.avif", link: "/category/men" },
  { id: 2, title: "Women Clothing", image: "/assets/img/all-images/home/categories1.avif", link: "/category/women" },
  { id: 3, title: "Electronics", image: "/assets/img/all-images/home/categories2.avif", link: "/category/electronics" },
  { id: 4, title: "Toys & Stationery", image: "/assets/img/all-images/home/categories3.avif", link: "/category/toys-stationery" },
  { id: 5, title: "Footwear", image: "/assets/img/all-images/home/categories.avif", link: "/category/footwear" },
  { id: 6, title: "Beauty Wellness", image: "/assets/img/all-images/home/categories1.avif", link: "/category/beauty-wellness" },
  { id: 7, title: "Electronics", image: "/assets/img/all-images/home/categories2.avif", link: "/category/electronics" },
  { id: 8, title: "Toys & Stationery", image: "/assets/img/all-images/home/categories3.avif", link: "/category/toys-stationery" },
  { id: 9, title: "Footwear", image: "/assets/img/all-images/home/categories.avif", link: "/category/footwear" },
  { id: 10, title: "Beauty Wellness", image: "/assets/img/all-images/home/categories1.avif", link: "/category/beauty-wellness" },
] },
  offers: { heading: "Bank & Wallet Offers", copyLabel: "copy_code", items: [
  {
    id: 1,
    discount: "GET 10% OFF",
    condition: "When you spend $20",
    validity: "Valid for 30 days",
    code: "FASTFESITVE",
    gradient: "warm",
  },
  {
    id: 2,
    discount: "GET 10% OFF",
    condition: "When you spend $20",
    validity: "Valid for 30 days",
    code: "FASTFESITVE",
    gradient: "blue",
  },
  {
    id: 3,
    discount: "GET 10% OFF",
    condition: "When you spend $20",
    validity: "Valid for 30 days",
    code: "FASTFESITVE",
    gradient: "red",
  },
  {
    id: 4,
    discount: "GET 10% OFF",
    condition: "When you spend $20",
    validity: "Valid for 30 days",
    code: "FASTFESITVE",
    gradient: "sky",
  },
   {
    id: 5,
    discount: "GET 10% OFF",
    condition: "When you spend $20",
    validity: "Valid for 30 days",
    code: "FASTFESITVE",
    gradient: "warm",
  },
  {
    id: 6,
    discount: "GET 10% OFF",
    condition: "When you spend $20",
    validity: "Valid for 30 days",
    code: "FASTFESITVE",
    gradient: "blue",
  },
  {
    id: 7,
    discount: "GET 10% OFF",
    condition: "When you spend $20",
    validity: "Valid for 30 days",
    code: "FASTFESITVE",
    gradient: "red",
  },
  {
    id: 8,
    discount: "GET 10% OFF",
    condition: "When you spend $20",
    validity: "Valid for 30 days",
    code: "FASTFESITVE",
    gradient: "sky",
  },
] },
  brands: {
    heading: "Brands Showcase",
    subtitle: "Explore our top-rated products loved by customers just like you. Find your new favorites today!",
    items: [
  {
    id: 1,
    name: "Hewlett-Packard",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/HP_logo_2012.svg",
    rating: 0,
    reviewCount: 10,
  },
  {
    id: 2,
    name: "NIKE",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Logo_NIKE.svg",
    rating: 0,
    reviewCount: 10,
  },
  {
    id: 3,
    name: "Reebok",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Reebok_International_logo.svg",
    rating: 0,
    reviewCount: 10,
  },
  {
    id: 4,
    name: "Van Heusen",
    logo: "",
    rating: 0,
    reviewCount: 10,
  },
  {
    id: 5,
    name: "Apple",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Apple_logo_black.svg",
    rating: 0,
    reviewCount: 10,
  },
  {
    id: 6,
    name: "Hennes & Mauritz",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/H%26M-Logo.svg",
    rating: 0,
    reviewCount: 10,
  },
  {
    id: 7,
    name: "Hewlett-Packard",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/HP_logo_2012.svg",
    rating: 0,
    reviewCount: 10,
  },
  {
    id: 8,
    name: "NIKE",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Logo_NIKE.svg",
    rating: 0,
    reviewCount: 10,
  },
  {
    id: 9,
    name: "Reebok",
    logo: "https://commons.wikimedia.org/wiki/Special:FilePath/Reebok_International_logo.svg",
    rating: 0,
    reviewCount: 10,
  },
],
  },
};

// Set NEXT_PUBLIC_CONTENT_API to the dashboard's endpoint. It must return JSON shaped
// like HomeContent; anything it leaves out keeps the default above.
const API = process.env.NEXT_PUBLIC_CONTENT_API;
const listeners = new Set<() => void>();
let content = DEFAULT_CONTENT;
let requested = false;

function merge<K extends keyof HomeContent>(key: K, data: Partial<HomeContent>): HomeContent[K] {
  const next = { ...DEFAULT_CONTENT[key], ...data?.[key] };
  return Array.isArray(next.items) ? next : DEFAULT_CONTENT[key];
}

async function load() {
  if (requested || !API) return;
  requested = true;
  try {
    const res = await fetch(API);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: Partial<HomeContent> = await res.json();
    content = {
      categories: merge("categories", data),
      offers: merge("offers", data),
      brands: merge("brands", data),
    };
    listeners.forEach((l) => l());
  } catch (error) {
    requested = false; // try again on the next visit to the page
    console.error("Could not load home content:", error);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => { listeners.delete(listener); };
}

export const useHomeContent = () =>
  useSyncExternalStore(subscribe, () => content, () => DEFAULT_CONTENT);

/** Repeats a short list so the looping carousel still fills the row. */
export const fill = <T,>(items: T[], min = 8): T[] =>
  items.length ? Array.from({ length: Math.ceil(min / items.length) }, () => items).flat() : [];
