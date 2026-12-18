'use client';
import { useMemo } from 'react';
import type { Delivery, Placement, Merchandising } from '@/lib/merchandising';
import { discount, inStock, nonNegative, fastest, byPopularity, newest, speedOptions } from '@/lib/merchandising';
import type { FilterConfig } from '@/components/comman/FilterPanel/FilterPanel';

export interface Product {
  id: string;
  slug: string;
  title: string;
  category: string;
  subcategory?: string;
  department?: string;
  sellerId?: string;
  sellerCity?: string;
  sellerArea?: string;
  sellerPincode?: string;
  distanceKm?: number;
  popularity?: number;
  delivery?: Delivery;
  trending?: Placement;
  gender?: string;
  color?: string;
  fabric?: string;
  dialShape?: string;
  size?: string;
  price: number;
  rating: number;
  reviewCount?: number;
  sellerName?: string;
  sellerRating?: number;
  createdAt?: string; // ISO date, used by New Releases
  imageUrl?: string;
  mrp?: number;
  stock?: number;
  inStock?: boolean;
  kurtaFabric?: string;
  dupattaColor?: string;
  combo?: string;
  discountPercent?: number;
  reversible?: 'yes' | 'no';
  usedFor?: string;
  smartcoins?: 'yes' | 'no';
  bodyMaterial?: string;
  fitShape?: string;
  bottomLength?: string;
  brand?: string;
  waistRise?: string;
  bottomStyle?: string;
  border?: string;
  [key: string]: unknown;
}

export type ActiveFilters = Record<string, string[]>;

const extra: FilterConfig[] = [
  { key: 'quick', label: 'Quick Commerce', type: 'checkbox' },
  { key: 'speed', label: 'Delivery speed', type: 'checkbox' },
  { key: 'sellerLocation', label: 'Seller location', type: 'checkbox' },
  { key: 'distance', label: 'Seller distance', type: 'checkbox' },
  { key: 'subcategory', label: 'Subcategory', type: 'checkbox' },
  { key: 'availability', label: 'Availability', type: 'checkbox' },
];

const norm = (value: string) => value.trim().toLowerCase();

// City, area and pincode of the seller: trimmed, blanks removed, no case-insensitive repeats.
const locations = (p: Product) => {
  const seen = new Set<string>();
  return [p.sellerCity, p.sellerArea, p.sellerPincode].flatMap(value => {
    const text = typeof value === 'string' ? value.trim() : '';
    if (!text || seen.has(norm(text))) return [];
    seen.add(norm(text));
    return [text];
  });
};

function matches(p: Product, key: string, value: string, settings: Merchandising) {
  switch (key) {
    case 'quick': return p.delivery?.quick === true;
    case 'speed': {
      const rule = speedOptions(settings).find(item => item.id === value);
      if (rule?.sameDay) return p.delivery?.sameDay === true;
      return nonNegative(rule?.underMinutes) && p.delivery?.minutes != null && p.delivery.minutes < rule.underMinutes;
    }
    case 'distance': {
      const limit = settings.distances?.find(item => item.id === value)?.maxKm;
      return nonNegative(limit) && nonNegative(p.distanceKm) && p.distanceKm <= limit;
    }
    case 'availability': return value === (inStock(p) ? 'in' : 'out');
    case 'sellerLocation': return locations(p).some(place => norm(place) === norm(value));
    case 'rating': return p.rating >= Number(value);
    case 'discount': return discount(p) >= Number(value);
    case 'price': {
      const [bound, number] = value.split(':');
      return bound === 'min' ? p.price >= Number(number) : p.price <= Number(number);
    }
    default: return String(p[key]) === value;
  }
}

function optionsFor(field: FilterConfig, products: Product[], settings: Merchandising) {
  const { key } = field;
  const thresholds = settings.filters?.[key]?.thresholds;
  if (key === 'quick') return [{ value: 'yes', label: field.label }];
  if (key === 'speed' || key === 'distance') {
    const rules = key === 'speed' ? speedOptions(settings) : settings.distances;
    return rules?.map(rule => ({ value: rule.id, label: rule.label })) ?? [];
  }
  if (key === 'sellerLocation') {
    const places = new Map<string, string>(); // lower case -> first spelling seen
    products.forEach(p => locations(p).forEach(place => { if (!places.has(norm(place))) places.set(norm(place), place); }));
    return [...places.values()].sort((a, b) => a.localeCompare(b)).map(value => ({ value, label: value }));
  }
  if (key === 'availability') {
    if (!products.some(p => p.stock != null || p.inStock != null)) return [];
    return [{ value: 'in', label: 'In stock' }, { value: 'out', label: 'Out of stock' }];
  }
  if (key === 'discount' || key === 'rating') {
    return thresholds?.map(n => ({ value: String(n), label: n + (key === 'rating' ? '★' : '%') + ' & above' }))
      ?? field.options ?? [];
  }
  const values = products.flatMap(p =>
    typeof p[key] === 'string' || typeof p[key] === 'number' ? [String(p[key])] : []);
  return [...new Set(values)].filter(Boolean).sort().map(value => ({
    value, label: field.options?.find(option => option.value === value)?.label || value,
  }));
}

export function useFacets(products: Product[], fields: FilterConfig[], settings: Merchandising, home = false) {
  return useMemo(() => (home ? [...fields, ...extra] : [...extra, ...fields]).flatMap(field => {
    const config = settings.filters?.[field.key];
    if (config?.visible === false) return [];
    const label = config?.label || field.label;
    if (field.type === 'range') return [{ ...field, label }];
    const choices = optionsFor({ ...field, label }, products, settings);
    const options = ['speed','distance','quick','availability','rating','discount'].includes(field.key)
      ? choices.filter(option => products.some(p => matches(p, field.key, option.value, settings)))
      : choices;
    return (home && fields.includes(field)) || options.length ? [{ ...field, label, options }] : [];
  }).sort((a, b) => (settings.filters?.[a.key]?.order ?? 0) - (settings.filters?.[b.key]?.order ?? 0)),
  [fields, products, settings, home]);
}

export function toggleFilter(active: ActiveFilters, field: FilterConfig, value: string) {
  const { key, type } = field;
  const values = active[key] ?? [];
  let next = values.filter(v => v !== value);
  if (type === 'range') {
    const prefix = value.split(':')[0] + ':';
    next = values.filter(v => !v.startsWith(prefix));
    if (value !== prefix) next.push(value);
  } else if (!values.includes(value)) {
    next = type === 'radio' ? [value] : [...values, value];
  }
  const result = { ...active, [key]: next };
  if (!next.length) delete result[key];
  return result;
}

const sorters: Record<string, (a: Product, b: Product) => number> = {
  'price-low': (a, b) => a.price - b.price,
  'price-high': (a, b) => b.price - a.price,
  rating: (a, b) => b.rating - a.rating,
  popularity: byPopularity,
  newest,
  fastest,
};

export const sortLabels: Record<string, string> = {
  relevance: 'Relevance', fastest: 'Fastest delivery', 'price-low': 'Price: Low to high',
  'price-high': 'Price: High to low', rating: 'Rating', popularity: 'Popularity', newest: 'Newest',
};

// Price needs both bounds; every other filter is OR inside the filter and AND between filters.
function passes(p: Product, active: ActiveFilters, settings: Merchandising, skip?: string) {
  return Object.entries(active).every(([key, values]) => {
    if (key === skip) return true;
    const test = (value: string) => matches(p, key, value, settings);
    return key === 'price' ? values.every(test) : values.some(test);
  });
}

const COUNTED = ['sellerLocation', 'speed'];

/** Adds `count` to the options of seller location and delivery speed: products left after the OTHER active filters. */
export function withFacetCounts(products: Product[], fields: FilterConfig[], active: ActiveFilters, settings: Merchandising): FilterConfig[] {
  return fields.map(field => {
    if (!COUNTED.includes(field.key) || !field.options) return field;
    const pool = products.filter(p => passes(p, active, settings, field.key));
    return { ...field, options: field.options.map(option => ({
      ...option, count: pool.filter(p => matches(p, field.key, option.value, settings)).length,
    })) };
  });
}

export function useProductFilters(products: Product[], active: ActiveFilters, sort: string, settings: Merchandising) {
  return useMemo(() => {
    const results = products.filter(p => passes(p, active, settings));
    if (Object.prototype.hasOwnProperty.call(sorters, sort)) results.sort(sorters[sort]);
    return results;
  }, [products, active, sort, settings]);
}
