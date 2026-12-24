import type { Product } from '@/components/hooks/useProductFilters';
import type { Seller } from '@/lib/merchandising';

export interface SellerSummary {
  id?: string;
  name: string;
  rating?: number;
  city?: string;
  area?: string;
  pincode?: string;
  categories: string[];
  count: number;
  /** Same value as `count`; SellerCard reads this name. */
  productCount: number;
}

export const sellerHref = (id: string) => '/seller/' + encodeURIComponent(id);

const isRating = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

function summarize(products: Product[], id?: string, store?: Seller): SellerSummary {
  const named = products.find((p) => p.sellerName);
  return {
    id,
    name: named?.sellerName || store?.name || id || 'Seller',
    rating:
      products.find((p) => isRating(p.sellerRating))?.sellerRating ??
      (isRating(store?.rating) ? store.rating : undefined),
    city: products.find((p) => p.sellerCity)?.sellerCity || store?.city,
    area: products.find((p) => p.sellerArea)?.sellerArea || store?.area,
    pincode: products.find((p) => p.sellerPincode)?.sellerPincode,
    categories: [...new Set(products.map((p) => p.category))],
    count: products.length,
    productCount: products.length,
  };
}

/** One summary per seller. Products with a sellerId group by it; older products group by sellerName. */
export function listSellers(products: Product[]): SellerSummary[] {
  const groups = new Map<string, { id?: string; items: Product[] }>();
  for (const product of products) {
    const key = product.sellerId
      ? 'id:' + product.sellerId
      : product.sellerName
        ? 'name:' + product.sellerName
        : '';
    if (!key) continue;
    const group = groups.get(key) ?? { id: product.sellerId, items: [] };
    group.items.push(product);
    groups.set(key, group);
  }
  return Array.from(groups.values(), ({ id, items }) => summarize(items, id));
}

export function getSeller(
  products: Product[],
  id: string,
  store?: Seller,
): SellerSummary | undefined {
  const items = products.filter((p) => p.sellerId === id);
  return items.length || store ? summarize(items, id, store) : undefined;
}

/* ---------- Filters, options and sorting for the /sellers page (pure helpers) ---------- */

export interface SellerFilters {
  q?: string;
  category?: string;
  location?: string;
}
export interface SellerFilterOption {
  value: string;
  count: number;
}
export type SellerSort = 'name' | 'rating' | 'products';

export const SELLER_SORTS: { value: SellerSort; label: string }[] = [
  { value: 'name', label: 'Name A-Z' },
  { value: 'rating', label: 'Rating high to low' },
  { value: 'products', label: 'Most products' },
];
export const DEFAULT_SELLER_SORT: SellerSort = 'name';

export const isSellerSort = (value: string): value is SellerSort =>
  SELLER_SORTS.some((sort) => sort.value === value);

const norm = (value?: string) => (value ?? '').trim().toLowerCase();
const compare = (a: string, b: string) =>
  a.localeCompare(b, 'en', { sensitivity: 'base', numeric: true });

// City, area and pincode of one seller: trimmed, blanks removed, no case-insensitive repeats.
function locationValues(seller: SellerSummary): string[] {
  const seen = new Set<string>();
  return [seller.city, seller.area, seller.pincode].flatMap((value) => {
    const text = value?.trim() ?? '';
    if (!text || seen.has(norm(text))) return [];
    seen.add(norm(text));
    return [text];
  });
}

/** q: every whitespace-separated term must match the name, city, area, pincode or a category. */
export function filterSellerSummaries(
  sellers: SellerSummary[],
  { q = '', category = '', location = '' }: SellerFilters,
): SellerSummary[] {
  const terms = norm(q).split(/\s+/).filter(Boolean);
  const wantedCategory = norm(category);
  const wantedLocation = norm(location);
  return sellers.filter((seller) => {
    if (wantedCategory && !seller.categories.some((item) => norm(item) === wantedCategory))
      return false;
    if (wantedLocation && !locationValues(seller).some((value) => norm(value) === wantedLocation))
      return false;
    if (!terms.length) return true;
    // Terms contain no whitespace, so joining the fields with a newline cannot create a match across two fields.
    const text = [seller.name, seller.city, seller.area, seller.pincode, ...seller.categories]
      .map(norm)
      .join('\n');
    return terms.every((term) => text.includes(term));
  });
}

function countOptions(groups: string[][]): SellerFilterOption[] {
  const options = new Map<string, SellerFilterOption>();
  for (const values of groups) {
    for (const value of values) {
      const key = norm(value);
      const option = options.get(key);
      if (option) option.count += 1;
      else options.set(key, { value, count: 1 });
    }
  }
  return Array.from(options.values()).sort((a, b) => compare(a.value, b.value));
}

/** Unique categories (sorted), with the number of sellers that sell in each. */
export const sellerCategoryOptions = (sellers: SellerSummary[]): SellerFilterOption[] =>
  countOptions(
    sellers.map((seller) => [
      ...new Map(
        seller.categories.filter((item) => item.trim()).map((item) => [norm(item), item.trim()]),
      ).values(),
    ]),
  );

/** Unique city / area / pincode values (sorted), with the number of sellers for each. */
export const sellerLocationOptions = (sellers: SellerSummary[]): SellerFilterOption[] =>
  countOptions(sellers.map(locationValues));

export function sortSellerSummaries(sellers: SellerSummary[], sort: SellerSort): SellerSummary[] {
  const byName = (a: SellerSummary, b: SellerSummary) => compare(a.name, b.name);
  const sorted = [...sellers];
  if (sort === 'rating')
    return sorted.sort((a, b) => (b.rating ?? -1) - (a.rating ?? -1) || byName(a, b));
  if (sort === 'products') return sorted.sort((a, b) => b.count - a.count || byName(a, b));
  return sorted.sort(byName);
}
