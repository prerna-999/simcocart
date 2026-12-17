import type { readCart } from '@/lib/Header';

// Demo store (browser only). Replace with API calls when the backend is ready.
const KEY = 'simcocart_orders';
export const STEPS = ['Order placed', 'Shipped', 'Out for delivery', 'Delivered'];
export const money = (n: number) => '₹' + n.toLocaleString('en-IN');

export type Item = { slug: string; title: string; price: number; qty: number; options: string; review?: { rating: number; text: string } };
export type Order = {
  id: string; at: number; items: Item[]; total: number; fast: boolean; payment: string;
  address: { name: string; phone: string; line: string; city: string; pincode: string };
  returnReason?: string;
};

export const toItems = (cart: ReturnType<typeof readCart>): Item[] =>
  cart.map(({ product, qty, options }) => ({ slug: product.slug, title: product.title, price: product.price, qty, options }));

export function readOrders(): Order[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function saveOrder(order: Order) {
  const list = readOrders();
  const index = list.findIndex(o => o.id === order.id);
  if (index < 0) list.unshift(order);
  else list[index] = order;
  localStorage.setItem(KEY, JSON.stringify(list));
}

// Simulated: one step per minute (fast) or per 2 minutes (standard).
export const stepOf = (o: Order) => Math.min(3, Math.floor((Date.now() - o.at) / (o.fast ? 60000 : 120000)));
