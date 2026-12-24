import type { Product } from '@/components/hooks/useProductFilters';
import { categories as catalog } from '@/data/categoryCatalog';
import { defaultHeaderConfig } from '@/data/HeaderData';
import { getSearchUrl } from '@/lib/Header';

// Pure helpers (no React). Terms are matched like searchProducts(): split on whitespace, every term must match.

export type SellerHit = {
  id?: string;
  name: string;
  rating?: number;
  city?: string;
  area?: string;
  pincode?: string;
  productCount: number;
  categories: string[];
};
export type CategoryHit = { label: string; href: string; parentLabel?: string };

const terms = (query: string) => query.trim().toLowerCase().split(/\s+/).filter(Boolean);
const clean = (value?: string) => value?.trim() || undefined;
const plain = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, ''); // 'T Shirts' and 'T-Shirts' are one category

/** 0 exact, 1 starts with the query, 2 a word starts with a term, 3 anything else that matched. */
function rank(label: string, query: string) {
  const text = label.toLowerCase();
  const q = query.trim().toLowerCase();
  if (!q) return 3;
  if (text === q) return 0;
  if (text.startsWith(q)) return 1;
  return terms(q).some((term) => text.split(/[\s,&/-]+/).some((word) => word.startsWith(term)))
    ? 2
    : 3;
}

/* ---------- Sellers ---------- */

/** Groups products by sellerId (falls back to sellerName). Build once per catalog, then filter per keystroke. */
export function buildSellerIndex(products: Product[]): SellerHit[] {
  const groups = new Map<string, { hit: SellerHit; slugs: Set<string>; names: Set<string> }>();
  for (const product of products) {
    const name = clean(product.sellerName);
    const id = clean(product.sellerId);
    const key = id ? 'id:' + id : name ? 'name:' + name.toLowerCase() : '';
    if (!key) continue;
    let group = groups.get(key);
    if (!group) {
      group = {
        hit: { id, name: name ?? id ?? 'Seller', productCount: 0, categories: [] },
        slugs: new Set(),
        names: new Set(),
      };
      groups.set(key, group);
    }
    const { hit } = group;
    if (!group.slugs.has(product.slug)) {
      group.slugs.add(product.slug);
      hit.productCount += 1;
    }
    if (!clean(hit.name) || (hit.name === hit.id && name)) hit.name = name ?? hit.name;
    if (hit.rating === undefined && Number.isFinite(product.sellerRating))
      hit.rating = product.sellerRating;
    hit.city ??= clean(product.sellerCity);
    hit.area ??= clean(product.sellerArea);
    hit.pincode ??= clean(product.sellerPincode);
    const category = clean(product.category);
    if (category && !group.names.has(category.toLowerCase())) {
      group.names.add(category.toLowerCase());
      hit.categories.push(category);
    }
  }
  return Array.from(groups.values(), (group) => group.hit);
}

export function filterSellers(index: SellerHit[], query: string): SellerHit[] {
  const wanted = terms(query);
  return index
    .filter((seller) => {
      const text = [seller.name, seller.city, seller.area, seller.pincode].join(' ').toLowerCase();
      return wanted.every((term) => text.includes(term));
    })
    .map((seller) => ({ seller, rank: rank(seller.name, query) }))
    .sort(
      (a, b) =>
        a.rank - b.rank ||
        b.seller.productCount - a.seller.productCount ||
        a.seller.name.localeCompare(b.seller.name),
    )
    .map((item) => item.seller);
}

export const searchSellers = (query: string, products: Product[]) =>
  filterSellers(buildSellerIndex(products), query);

/* ---------- Categories ---------- */

/** Category tree from HeaderData + categoryCatalog, plus product.category values the tree does not know. */
export function buildCategoryIndex(products: Product[] = []): CategoryHit[] {
  const items: CategoryHit[] = [];
  for (const parent of defaultHeaderConfig.categories) {
    if (parent.href) items.push({ label: parent.label, href: parent.href });
    for (const child of parent.children ?? [])
      if (child.href)
        items.push({ label: child.label, href: child.href, parentLabel: parent.label });
  }
  for (const parent of catalog) {
    items.push({ label: parent.name, href: '/category/' + parent.slug });
    for (const sub of parent.subcategories)
      items.push({
        label: sub.name,
        href: '/category/' + parent.slug + '/' + sub.slug,
        parentLabel: parent.name,
      });
  }
  const hrefs = new Set<string>();
  const labels = new Set<string>();
  const unique = items.filter((item) => {
    const key = item.label.toLowerCase() + '|' + (item.parentLabel ?? '').toLowerCase();
    if (hrefs.has(item.href) || labels.has(key)) return false;
    hrefs.add(item.href);
    labels.add(key);
    return true;
  });
  const known = new Set(unique.map((item) => plain(item.label)));
  for (const product of products) {
    const label = clean(product.category);
    if (!label || known.has(plain(label))) continue;
    known.add(plain(label));
    unique.push({ label, href: getSearchUrl('', label) });
  }
  return unique;
}

export function filterCategories(index: CategoryHit[], query: string): CategoryHit[] {
  const wanted = terms(query);
  return index
    .filter((item) => {
      const text = (item.label + ' ' + (item.parentLabel ?? '')).toLowerCase();
      return wanted.every((term) => text.includes(term));
    })
    .map((item) => ({ item, rank: rank(item.label, query) }))
    .sort((a, b) => a.rank - b.rank || a.item.label.localeCompare(b.item.label))
    .map((entry) => entry.item);
}

export const searchCategories = (query: string, products: Product[] = []) =>
  filterCategories(buildCategoryIndex(products), query);

/* ---------- Highlighting ---------- */

/** Splits text into plain parts so the UI can wrap matches in <mark>. Never returns HTML. */
export function highlightParts(text: string, query: string): { text: string; match: boolean }[] {
  const wanted = [...new Set(terms(query))]
    .sort((a, b) => b.length - a.length)
    .map((term) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  if (!wanted.length) return [{ text, match: false }];
  return text
    .split(new RegExp('(' + wanted.join('|') + ')', 'i'))
    .filter(Boolean)
    .map((part) => ({
      text: part,
      match: wanted.some((term) => new RegExp('^' + term + '$', 'i').test(part)),
    }));
}
