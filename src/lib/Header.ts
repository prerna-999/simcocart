import { showToast } from '@/components/feedback';
import type { Product } from '@/components/hooks/useProductFilters';
import { getProductBySlug } from '@/data/allProducts';

export const PINCODE_KEY = 'simcocart_pincode';
export const CART_KEY = 'simcocart_cart';
export const USER_KEY = 'simcocart_user';
export { PINCODE_REGEX } from './pincode';

export function productHref(slug: string, remote = false) {
  return remote ? '/product?slug=' + encodeURIComponent(slug) : '/product/' + slug;
}

// Price/image/stock of the chosen variant, saved with its cart line
export interface LineOverride {
  price: number;
  mrp?: number;
  imageUrl?: string;
  variantStock?: number;
}

export function readCart(raw?: string) {
  try {
    const items: {
      slug: string;
      qty: number;
      snapshot?: Product;
      options?: string;
      override?: LineOverride;
    }[] = JSON.parse(raw ?? (localStorage.getItem(CART_KEY) || '[]'));
    if (!Array.isArray(items)) return [];
    return items.flatMap((item) => {
      if (typeof item?.slug !== 'string' || !Number.isSafeInteger(item.qty) || item.qty < 1)
        return [];
      const remote =
        item.snapshot?.slug === item.slug &&
        Number.isFinite(item.snapshot?.price) &&
        typeof item.snapshot?.title === 'string';
      const product = remote ? item.snapshot : getProductBySlug(item.slug);
      const options = typeof item.options === 'string' ? item.options : '';
      const override = Number.isFinite(item.override?.price) ? item.override : undefined;
      return product
        ? [
            {
              product: override ? { ...product, ...override } : product,
              qty: item.qty,
              remote,
              options,
              override,
            },
          ]
        : [];
    });
  } catch {
    return [];
  }
}

export function canAdd(product: Product, qty: number, amount = 1) {
  if (product.inStock === false) return false;
  return product.stock === undefined || qty + amount <= product.stock;
}

// options = chosen colour/size; each choice is kept as its own cart line
export function changeCart(
  slug: string,
  delta: number,
  current?: Product,
  options = '',
  override?: LineOverride,
) {
  const cart = readCart().map(({ product, qty, remote, options, override }) => ({
    slug: product.slug,
    qty,
    options,
    override,
    snapshot: remote ? product : undefined,
  }));
  const line = cart.find((item) => item.slug === slug && item.options === options);
  const inCart = cart.reduce((sum, item) => (item.slug === slug ? sum + item.qty : sum), 0);
  if (delta > 0) {
    const product = current ?? line?.snapshot ?? getProductBySlug(slug);
    if (!product || !canAdd(product, inCart, delta)) return;
    const limit = (override ?? line?.override)?.variantStock;
    if (limit !== undefined && (line?.qty ?? 0) + delta > limit) return;
  }
  if (line) {
    line.qty += delta;
    if (current) line.snapshot = current;
    if (override) line.override = override;
  } else if (delta > 0) cart.push({ slug, qty: delta, options, override, snapshot: current });

  try {
    localStorage.setItem(CART_KEY, JSON.stringify(cart.filter((item) => item.qty > 0)));
    window.dispatchEvent(new Event('cart-updated'));
  } catch {
    showToast('Could not save your cart. Please enable browser storage.');
  }
}

export function readUserDetails(): { email?: string; since?: string; mobile?: string } {
  try {
    const user = JSON.parse(localStorage.getItem(USER_KEY) || 'null');
    return { email: user?.email, since: user?.since, mobile: user?.mobile };
  } catch {
    return {};
  }
}

export function setUserName(name: string | null, email?: string, mobile?: string) {
  if (name) {
    const old = readUserDetails();
    localStorage.setItem(
      USER_KEY,
      JSON.stringify({
        name,
        email: email ?? old.email,
        mobile: mobile || old.mobile,
        since: old.since || new Date().toISOString(),
      }),
    );
  } else localStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event('user-updated'));
}

export const readUserName = (): string | null => {
  try {
    const name = JSON.parse(localStorage.getItem(USER_KEY) || 'null')?.name;
    return typeof name === 'string' ? name : null;
  } catch {
    return null;
  }
};

export const getSearchUrl = (q: string, category = '') => {
  const params = new URLSearchParams();
  if (q.trim()) params.set('q', q.trim());
  if (category) params.set('category', category);
  return params.toString() ? `/search?${params}` : '';
};
