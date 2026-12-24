import { readCart, type LineOverride } from '@/lib/Header';
import type { Product } from '@/components/hooks/useProductFilters';

const KEY = 'simcocart_buy_now';
type Line = {
  slug: string;
  qty: number;
  options: string;
  override: LineOverride;
  snapshot?: Product;
};

export function saveBuyNow(line: Line): boolean {
  try {
    sessionStorage.setItem(KEY, JSON.stringify([line]));
    return true;
  } catch {
    return false;
  }
}
export function readBuyNow() {
  try {
    return readCart(sessionStorage.getItem(KEY) ?? '[]');
  } catch {
    return [];
  }
}
export function clearBuyNow() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    /* storage blocked */
  }
}
