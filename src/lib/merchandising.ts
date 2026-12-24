import type { Product } from '@/components/hooks/useProductFilters';

export interface Placement {
  visible?: boolean;
  order?: number;
}

export interface Campaign extends Placement {
  id: string;
  heading: string;
  description?: string;
  image: string;
  mobileImage?: string;
  discountLabel?: string;
  cta?: string;
  href?: string;
  startsAt?: string;
  endsAt?: string;
}

export interface Seller extends Placement {
  id: string;
  name: string;
  featured?: boolean;
  logo?: string;
  area?: string;
  city?: string;
  pincode?: string;
  rating?: number;
  distanceKm?: number;
  minutes?: number;
  available?: boolean;
  servicePincodes?: string[];
  href?: string;
}

export interface Delivery {
  available?: boolean;
  minutes?: number;
  quick?: boolean;
  badge?: string;
  sameDay?: boolean;
  pincode?: string;
}

export interface SpeedOption {
  id: string;
  label: string;
  underMinutes?: number;
  sameDay?: boolean;
}

/**
 * Delivery speed choices used when the catalog settings (settings.speeds) are missing or empty.
 * Same rules as the API: underMinutes is "strictly under", sameDay needs delivery.sameDay.
 */
export const DEFAULT_SPEEDS: SpeedOption[] = [
  { id: 'under-30', label: 'Under 30 min', underMinutes: 30 },
  { id: 'under-60', label: 'Under 1 hour', underMinutes: 60 },
  { id: 'same-day', label: 'Same day', sameDay: true },
];

export type SectionKey = 'seasonal' | 'fastest' | 'sellers' | 'trending';
export interface SectionSettings extends Placement {
  title?: string;
  description?: string;
  limit?: number;
}

export interface Merchandising {
  sections?: Partial<Record<SectionKey, SectionSettings>>;
  campaigns?: Campaign[];
  sellers?: Seller[];
  quickMinutes?: number;
  quickBadge?: string;
  speeds?: SpeedOption[];
  distances?: { id: string; label: string; maxKm: number }[];
  filters?: Record<string, Placement & { label?: string; thresholds?: number[] }>;
  sorts?: Record<string, Placement & { label?: string }>;
}

export function ordered<T extends Placement>(items: T[]) {
  return items
    .filter((item) => item.visible !== false)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function safeLink(value?: string) {
  return value && /^(?:\/(?![\/\\])|https?:\/\/)/i.test(value) ? value : undefined;
}

export function nonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function discount(product: Product) {
  if (nonNegative(product.discountPercent)) return product.discountPercent;
  return product.mrp && product.mrp > product.price
    ? Math.round(100 * (1 - product.price / product.mrp))
    : 0;
}

export function inStock(product: Product) {
  return product.inStock !== false && (product.stock == null || product.stock > 0);
}

export function serves(seller: Seller, pin: string) {
  return (
    seller.available !== false && (!seller.servicePincodes || seller.servicePincodes.includes(pin))
  );
}

// The feed is scoped to the requested PIN. Never infer delivery from a header estimate.
export function prepareProducts(products: Product[], settings: Merchandising, pin: string) {
  const stores = new Map(settings.sellers?.map((store) => [store.id, store]));
  return products.map((product) => {
    const seller = product.sellerId ? stores.get(product.sellerId) : undefined;
    const service = product.delivery;
    const eligible =
      pin &&
      service &&
      inStock(product) &&
      service.available !== false &&
      (!service.pincode || service.pincode === pin) &&
      (!seller || serves(seller, pin));
    const minutes = eligible && nonNegative(service?.minutes) ? service.minutes : undefined;
    const quick =
      !!eligible &&
      (service?.quick ??
        (minutes != null &&
          nonNegative(settings.quickMinutes) &&
          minutes <= settings.quickMinutes));
    return {
      ...product,
      sellerName: product.sellerName || seller?.name,
      sellerCity: product.sellerCity || seller?.city,
      sellerArea: product.sellerArea || seller?.area,
      sellerPincode: product.sellerPincode || seller?.pincode,
      distanceKm: pin ? (product.distanceKm ?? seller?.distanceKm) : undefined,
      delivery: eligible
        ? { ...service, minutes, quick, badge: service?.badge || settings.quickBadge }
        : undefined,
    };
  });
}

export function trending(products: Product[]) {
  return products
    .filter((p) => p.trending && p.trending.visible !== false)
    .sort((a, b) => (a.trending?.order ?? 0) - (b.trending?.order ?? 0));
}

export const popularityScore = (p: Product) => p.popularity ?? p.reviewCount ?? p.rating;

export function byPopularity(a: Product, b: Product) {
  return popularityScore(b) - popularityScore(a);
}

const addedAt = (p: Product) => {
  const time = typeof p.createdAt === 'string' ? Date.parse(p.createdAt) : NaN;
  return Number.isNaN(time) ? -Infinity : time;
};

// Newest first; products with no valid createdAt go last.
export function newest(a: Product, b: Product) {
  const x = addedAt(a),
    y = addedAt(b);
  return x === y ? 0 : y > x ? 1 : -1;
}

export const bestSellers = (products: Product[]) => [...products].sort(byPopularity);
export const newReleases = (products: Product[]) => [...products].sort(newest);

export const speedOptions = (settings: Merchandising) =>
  settings.speeds?.length ? settings.speeds : DEFAULT_SPEEDS;

// Smallest delivery.minutes first; products without an estimate go last (and keep their order).
export function fastest(a: Product, b: Product) {
  const x = a.delivery?.minutes,
    y = b.delivery?.minutes;
  if (x == null || y == null) return x == null ? (y == null ? 0 : 1) : -1;
  return x - y;
}
