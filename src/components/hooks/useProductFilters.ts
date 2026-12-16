'use client';
import { useMemo } from 'react';
import type { Delivery, Placement, Merchandising } from '@/lib/merchandising';
import { discount, inStock, nonNegative, fastest } from '@/lib/merchandising';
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

const locations = (p: Product) => [p.sellerCity, p.sellerArea, p.sellerPincode].filter((v): v is string => !!v);

function matches(p: Product, key: string, value: string, settings: Merchandising) {
  switch (key) {
    case 'quick': return p.delivery?.quick === true;
    case 'speed': {
      const rule = settings.speeds?.find(item => item.id === value);
      if (rule?.sameDay) return p.delivery?.sameDay === true;
      return nonNegative(rule?.underMinutes) && p.delivery?.minutes != null && p.delivery.minutes < rule.underMinutes;
    }
    case 'distance': {
      const limit = settings.distances?.find(item => item.id === value)?.maxKm;
      return nonNegative(limit) && nonNegative(p.distanceKm) && p.distanceKm <= limit;
    }
    case 'availability': return value === (inStock(p) ? 'in' : 'out');
    case 'sellerLocation': return locations(p).includes(value);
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
    const rules = key === 'speed' ? settings.speeds : settings.distances;
    return rules?.map(rule => ({ value: rule.id, label: rule.label })) ?? [];
  }
  if (key === 'availability') {
    if (!products.some(p => p.stock != null || p.inStock != null)) return [];
    return [{ value: 'in', label: 'In stock' }, { value: 'out', label: 'Out of stock' }];
  }
  if (key === 'discount' || key === 'rating') {
    return thresholds?.map(n => ({ value: String(n), label: n + (key === 'rating' ? '★' : '%') + ' & above' }))
      ?? field.options ?? [];
  }
  const values = products.flatMap(p => key === 'sellerLocation' ? locations(p) :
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
  popularity: (a, b) => (b.popularity ?? b.reviewCount ?? 0) - (a.popularity ?? a.reviewCount ?? 0),
  fastest,
};

export const sortLabels: Record<string, string> = {
  relevance: 'Relevance', fastest: 'Fastest delivery', 'price-low': 'Price: Low to high',
  'price-high': 'Price: High to low', rating: 'Rating', popularity: 'Popularity',
};

export function useProductFilters(products: Product[], active: ActiveFilters, sort: string, settings: Merchandising) {
  return useMemo(() => {
    const filters = Object.entries(active);
    const results = products.filter(p => filters.every(([key, values]) => {
      const test = (value: string) => matches(p, key, value, settings);
      return key === 'price' ? values.every(test) : values.some(test);
    }));
    if (Object.prototype.hasOwnProperty.call(sorters, sort)) results.sort(sorters[sort]);
    return results;
  }, [products, active, sort, settings]);
}
