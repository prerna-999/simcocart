import { useSyncExternalStore } from 'react';
import { COUPONS } from './pricing';

export interface Category {
  id: number;
  title: string;
  image: string;
  link?: string;
}
export interface Offer {
  id: number;
  discount: string;
  condition: string;
  validity: string;
  code: string;
  gradient: 'warm' | 'blue' | 'red' | 'sky';
}
export interface Brand {
  id: number;
  name: string;
  logo: string;
  rating: number;
  reviewCount: number;
}

export interface HomeContent {
  categories: { heading: string; buttonLabel: string; items: Category[] };
  offers: { heading: string; copyLabel: string; items: Offer[] };
  brands: { heading: string; subtitle: string; items: Brand[] };
}

export const DEFAULT_CONTENT: HomeContent = {
  categories: {
    heading: 'Shop by Categories',
    buttonLabel: 'Shop Now',
    items: [
      {
        id: 1,
        title: 'Men Clothing',
        image: '/assets/img/all-images/home/categories1.avif',
        link: '/category/men',
      },
      {
        id: 2,
        title: 'Women Clothing',
        image: '/assets/img/all-images/home/categories2.avif',
        link: '/category/women',
      },
      {
        id: 3,
        title: 'Electronics',
        image: '/assets/img/all-images/home/categories3.avif',
        link: '/category/electronics',
      },
      {
        id: 4,
        title: 'Toys & Stationery',
        image: '/assets/img/all-images/home/categories.avif',
        link: '/category/toys-stationery',
      },
      {
        id: 5,
        title: 'Footwear',
        image: '/assets/img/all-images/home/categories3.avif',
        link: '/category/footwear',
      },
      {
        id: 6,
        title: 'Beauty Wellness',
        image: '/assets/img/all-images/home/categories1.avif',
        link: '/category/beauty-wellness',
      },
    ],
  },
  offers: {
    heading: 'Bank & Wallet Offers',
    copyLabel: 'Copy code',
    items: COUPONS.map((coupon, i): Offer => ({
      id: i + 1,
      discount:
        coupon.type === 'percent'
          ? `GET ${coupon.value}% OFF`
          : coupon.type === 'flat'
            ? `GET ₹${coupon.value} OFF`
            : 'FREE DELIVERY',
      condition: coupon.minSubtotal
        ? `On orders of ₹${coupon.minSubtotal} or more`
        : 'On any order',
      validity: coupon.maxDiscount
        ? `Save up to ₹${coupon.maxDiscount}`
        : 'Apply the code in your cart',
      code: coupon.code,
      gradient: (['warm', 'blue', 'red', 'sky'] as const)[i % 4],
    })),
  },
  brands: {
    heading: 'Brands Showcase',
    subtitle:
      'Explore our top-rated products loved by customers just like you. Find your new favorites today!',
    items: [
      {
        id: 1,
        name: 'Hewlett-Packard',
        logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/HP_logo_2012.svg',
        rating: 0,
        reviewCount: 0,
      },
      {
        id: 2,
        name: 'NIKE',
        logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/Logo_NIKE.svg',
        rating: 0,
        reviewCount: 0,
      },
      {
        id: 3,
        name: 'Reebok',
        logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/Reebok_International_logo.svg',
        rating: 0,
        reviewCount: 0,
      },
      {
        id: 4,
        name: 'Van Heusen',
        logo: '',
        rating: 0,
        reviewCount: 0,
      },
      {
        id: 5,
        name: 'Apple',
        logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/Apple_logo_black.svg',
        rating: 0,
        reviewCount: 0,
      },
      {
        id: 6,
        name: 'Hennes & Mauritz',
        logo: 'https://commons.wikimedia.org/wiki/Special:FilePath/H%26M-Logo.svg',
        rating: 0,
        reviewCount: 0,
      },
    ],
  },
};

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
      categories: merge('categories', data),
      offers: merge('offers', data),
      brands: merge('brands', data),
    };
    listeners.forEach((l) => l());
  } catch (error) {
    requested = false; // try again on the next visit to the page
    console.error('Could not load home content:', error);
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  load();
  return () => {
    listeners.delete(listener);
  };
}

export const useHomeContent = () =>
  useSyncExternalStore(
    subscribe,
    () => content,
    () => DEFAULT_CONTENT,
  );
