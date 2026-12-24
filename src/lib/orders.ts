import type { readCart } from '@/lib/Header';
import { getReturns, hasReturn, RETURN_REASONS, type ReturnRequest } from '@/lib/returns';

// Demo store (browser only). Replace with API calls when the backend is ready.
const KEY = 'simcocart_orders';
export const STEPS = ['Order placed', 'Shipped', 'Out for delivery', 'Delivered'];
// Whole rupees stay as before (₹1,299); paise show two digits (₹152.54).
export const money = (n: number) =>
  '₹' +
  n.toLocaleString('en-IN', {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });

export type Item = {
  slug: string;
  title: string;
  price: number;
  qty: number;
  options: string;
  imageUrl?: string;
  hsn?: string;
  gstRate?: number;
  review?: { rating: number; text: string };
  returnable?: boolean;
  sellerId?: string;
  sellerName?: string;
};
export type Order = {
  id: string;
  at: number;
  items: Item[];
  total: number;
  fast: boolean;
  payment: string;
  address: { name: string; phone: string; line: string; city: string; pincode: string };
  returnReason?: string;
  returns?: ReturnRequest[];
  trackingId?: string;
  courier?: string;
  invoiceNo?: string;
  paymentLabel?: string;
  paymentRef?: string;
  paymentStatus?: 'paid' | 'pending_cod';
  deliveryMethod?: import('./pricing').DeliveryMethod;
  eta?: string;
  addressLabel?: string;
  pricing?: import('./pricing').Pricing;
  // Added with the cart price breakup. Orders saved before that do not have them.
  couponCode?: string;
  couponDiscount?: number;
  deliveryCharge?: number;
  gstAmount?: number;
  deliverySlot?: string;
  deliveryInstructions?: string;
};

export const toItems = (cart: ReturnType<typeof readCart>): Item[] =>
  cart.map(({ product, qty, options }) => ({
    slug: product.slug,
    title: product.title,
    price: product.price,
    imageUrl: product.imageUrl,
    qty,
    options,
    sellerId: product.sellerId,
    sellerName: product.sellerName,
  }));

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
  const index = list.findIndex((o) => o.id === order.id);
  if (index < 0) list.unshift(order);
  else list[index] = order;
  localStorage.setItem(KEY, JSON.stringify(list));
}

// Simulated: one step per minute (fast) or per 2 minutes (standard).
export const stepOf = (o: Order) => Math.min(3, Math.floor((Date.now() - o.at) / STEP_MS(o)));
export const STEP_MS = (o: Order) => (o.fast ? 60000 : 120000);
export type OrderStatus =
  'placed' | 'shipped' | 'out_for_delivery' | 'delivered' | 'return_requested';
const statuses: OrderStatus[] = ['placed', 'shipped', 'out_for_delivery', 'delivered'];
export const STATUS_LABELS: Record<OrderStatus, string> = {
  placed: 'Order placed',
  shipped: 'Shipped',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  return_requested: 'Return requested',
};
export const orderStatus = (o: Order): OrderStatus =>
  hasReturn(o) ? 'return_requested' : statuses[Math.max(0, stepOf(o))];
export const isFastest = (o: Order) => o.fast || o.deliveryMethod === 'fastest';
export const estimatedDelivery = (o: Order) =>
  stepOf(o) >= 3 ? undefined : o.eta || (isFastest(o) ? 'Today' : 'In 3–7 days');
export const orderHash = (id: string) =>
  Array.from(id).reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 0);
export const trackingInfo = (o: Order) => ({
  trackingId: o.trackingId || 'SCT' + String(orderHash(o.id)).padStart(10, '0'),
  courier: o.courier || (isFastest(o) ? 'Simcocart Express' : 'Simcocart Standard'),
});
export type TrackingEvent = {
  label: string;
  state: 'done' | 'current' | 'pending';
  at?: number;
  note?: string;
};
// Simulated. Replace with courier/backend tracking events when the API is ready.
export function trackingEvents(o: Order): TrackingEvent[] {
  const step = Math.max(0, stepOf(o));
  const returned = hasReturn(o);
  const events: TrackingEvent[] = STEPS.map((label, i) => ({
    label,
    state: i < step || (returned && i === step) ? 'done' : i === step ? 'current' : 'pending',
    at: i <= step ? o.at + i * STEP_MS(o) : undefined,
  }));
  if (returned)
    events.push({
      label: 'Return requested',
      state: 'current',
      note:
        o.returnReason ||
        RETURN_REASONS.find((x) => x.code === getReturns(o).find((q) => !q.cancelledAt)?.reason)
          ?.label,
    });
  return events;
}
