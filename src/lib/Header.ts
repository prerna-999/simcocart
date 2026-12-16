import type { Product } from '@/components/hooks/useProductFilters';
import { getProductBySlug } from '@/data/allProducts';

export const PINCODE_KEY = "simcocart_pincode";
export const CART_KEY = "simcocart_cart";
export const USER_KEY = "simcocart_user";
export { PINCODE_REGEX } from "./pincode";

export function productHref(slug: string, remote = false) {
  return remote ? '/product?slug=' + encodeURIComponent(slug) : '/product/' + slug;
}

export function readCart() {
  try {
    const items: { slug: string; qty: number; snapshot?: Product }[] = JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    if (!Array.isArray(items)) return [];
    return items.flatMap(item => {
      if (typeof item?.slug !== "string" || !Number.isSafeInteger(item.qty) || item.qty < 1) return [];
      const remote = item.snapshot?.slug === item.slug && Number.isFinite(item.snapshot?.price) && typeof item.snapshot?.title === 'string';
      const product = remote ? item.snapshot : getProductBySlug(item.slug);
      return product ? [{ product, qty: item.qty, remote }] : [];
    });
  } catch {
    return [];
  }
}

export function canAdd(product: Product, qty: number, amount = 1) {
  if (product.inStock === false) return false;
  return product.stock === undefined || qty + amount <= product.stock;
}

export function changeCart(slug: string, delta: number, current?: Product) {
  const cart = readCart().map(({ product, qty, remote }) => ({ slug: product.slug, qty, snapshot: remote ? product : undefined }));
  const line = cart.find(item => item.slug === slug);
  if (delta > 0) {
    const product = current ?? line?.snapshot ?? getProductBySlug(slug);
    if (!product || !canAdd(product, line?.qty ?? 0, delta)) return;
  }
  if (line) {
    line.qty += delta;
    if (current) line.snapshot = current;
  }
  else if (delta > 0) cart.push({ slug, qty: delta, snapshot: current });

  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart.filter(item => item.qty > 0)));
    window.dispatchEvent(new Event("cart-updated"));
  } catch {
    window.alert("Could not save your cart. Please enable browser storage.");
  }
}

export function setUserName(name: string | null) {
  if (name) localStorage.setItem(USER_KEY, JSON.stringify({ name }));
  else localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event("user-updated"));
}

export const readUserName = (): string | null => {
  try {
    const name = JSON.parse(localStorage.getItem(USER_KEY) || "null")?.name;
    return typeof name === "string" ? name : null;
  } catch {
    return null;
  }
};

/* /search?q=...&category=... (empty values are skipped) */
export const getSearchUrl = (q: string, category = "") => {
  const params = new URLSearchParams();
  if (q.trim()) params.set("q", q.trim());
  if (category) params.set("category", category);
  return params.toString() ? `/search?${params}` : "";
};