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
  return items.filter(item => item.visible !== false).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
}

export function safeLink(value?: string) {
  return value && /^(?:\/(?![\/\\])|https?:\/\/)/i.test(value) ? value : undefined;
}

export function nonNegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

export function discount(product: Product) {
  if (nonNegative(product.discountPercent)) return product.discountPercent;
  return product.mrp && product.mrp > product.price ? Math.round(100 * (1 - product.price / product.mrp)) : 0;
}

export function inStock(product: Product) {
  return product.inStock !== false && (product.stock == null || product.stock > 0);
}

export function serves(seller: Seller, pin: string) {
  return seller.available !== false && (!seller.servicePincodes || seller.servicePincodes.includes(pin));
}

// The feed is scoped to the requested PIN. Never infer delivery from a header estimate.
export function prepareProducts(products: Product[], settings: Merchandising, pin: string) {
  const stores = new Map(settings.sellers?.map(store => [store.id, store]));
  return products.map(product => {
    const seller = product.sellerId ? stores.get(product.sellerId) : undefined;
    const service = product.delivery;
    const eligible = pin && service && inStock(product) && service.available !== false &&
      (!service.pincode || service.pincode === pin) && (!seller || serves(seller, pin));
    const minutes = eligible && nonNegative(service?.minutes) ? service.minutes : undefined;
    const quick = !!eligible && (service?.quick ?? (minutes != null &&
      nonNegative(settings.quickMinutes) && minutes <= settings.quickMinutes));
    return {
      ...product,
      sellerName: product.sellerName || seller?.name,
      sellerCity: product.sellerCity || seller?.city,
      sellerArea: product.sellerArea || seller?.area,
      sellerPincode: product.sellerPincode || seller?.pincode,
      distanceKm: pin ? product.distanceKm ?? seller?.distanceKm : undefined,
      delivery: eligible ? { ...service, minutes, quick, badge: service?.badge || settings.quickBadge } : undefined,
    };
  });
}

export function trending(products: Product[]) {
  return products.filter(p => p.trending && p.trending.visible !== false)
    .sort((a, b) => (a.trending?.order ?? 0) - (b.trending?.order ?? 0));
}

export function fastest(a: Product, b: Product) {
  return (a.delivery?.minutes ?? Infinity) - (b.delivery?.minutes ?? Infinity);
}
