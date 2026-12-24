import { isPrepaid } from '@/lib/payment';
import type { Product } from '@/components/hooks/useProductFilters';
import { money } from '@/lib/orders';

// Demo pricing. Replace with API calls when the backend is ready.
// Pure and framework-free: Cart and Checkout both call computePricing(), so they can never disagree.
// All math runs in paise (integers). Results are converted to rupees once, at the end.

export type DeliveryMethod = 'standard' | 'fastest';
export type CouponType = 'percent' | 'flat' | 'freeship';

/** The part of a cart line that pricing needs. The lines from useCart() / readCart() fit this. */
export interface PricingLine {
  product: Product;
  qty: number;
}

export const STANDARD_DELIVERY_CHARGE = 79;
export const FREE_DELIVERY_ABOVE = 999; // standard delivery, prepaid orders only
export const FASTEST_DELIVERY_CHARGE = 149; // flat, never free by order value
export const PREPAID_PAYMENTS: readonly string[] = ['UPI', 'card', 'wallet'];

// Assumed flat rate. Replace with per-product HSN/GST rate when the backend provides it.
export const DEFAULT_GST_RATE = 18;

export const DELIVERY_METHODS: Record<
  DeliveryMethod,
  {
    label: string;
    description: string;
    charge: number;
    /** Subtotal at which a prepaid order gets free delivery. Leave undefined for "never free by order value". */
    freeAbove?: number;
    /** Whether a FREESHIP-type coupon waives this method's charge. */
    couponWaivable: boolean;
  }
> = {
  standard: {
    label: 'Standard Delivery',
    description: 'Metro 3–5 business days, other 5–7 business days',
    charge: STANDARD_DELIVERY_CHARGE,
    freeAbove: FREE_DELIVERY_ABOVE,
    couponWaivable: true,
  },
  fastest: {
    label: 'Fastest Delivery',
    description: 'Same-day / express delivery',
    charge: FASTEST_DELIVERY_CHARGE,
    couponWaivable: true,
  },
};

export const FASTEST_UNAVAILABLE_REASON = 'Not available for some items in your cart';

export interface Coupon {
  code: string;
  description: string;
  type: CouponType;
  /** percent: 10 = 10% off. flat: rupees off. freeship: unused. */
  value: number;
  minSubtotal: number;
  /** Cap in rupees for percent coupons. */
  maxDiscount?: number;
}

export const COUPONS: Coupon[] = [
  {
    code: 'SAVE10',
    description: '10% off up to ₹200',
    type: 'percent',
    value: 10,
    minSubtotal: 499,
    maxDiscount: 200,
  },
  {
    code: 'FLAT100',
    description: '₹100 off on orders of ₹999 or more',
    type: 'flat',
    value: 100,
    minSubtotal: 999,
  },
  {
    code: 'FREESHIP',
    description: 'Free delivery on any order',
    type: 'freeship',
    value: 0,
    minSubtotal: 0,
  },
];

export type CouponResult =
  { ok: true; coupon: Coupon; discount: number } | { ok: false; reason: string };

const toPaise = (rupees: number) => Math.round(rupees * 100);
const toRupees = (paise: number) => paise / 100;

/** Codes are case-insensitive and trimmed. `discount` is in rupees; a freeship coupon has discount 0. */
export function applyCoupon(code: string, subtotal: number): CouponResult {
  const wanted = code.trim().toUpperCase();
  if (!wanted) return { ok: false, reason: 'Enter a coupon code' };
  const coupon = COUPONS.find((item) => item.code === wanted);
  if (!coupon) return { ok: false, reason: 'Invalid coupon code' };
  const subtotalP = Math.max(0, toPaise(subtotal));
  const minP = toPaise(coupon.minSubtotal);
  if (subtotalP < minP)
    return {
      ok: false,
      reason: 'Add ' + money(toRupees(minP - subtotalP)) + ' more to use this coupon',
    };
  let discountP = 0;
  if (coupon.type === 'percent') {
    discountP = Math.round((subtotalP * coupon.value) / 100);
    if (coupon.maxDiscount !== undefined)
      discountP = Math.min(discountP, toPaise(coupon.maxDiscount));
  } else if (coupon.type === 'flat') {
    discountP = toPaise(coupon.value);
  }
  return { ok: true, coupon, discount: toRupees(Math.min(Math.max(0, discountP), subtotalP)) };
}

/** Fastest needs every item to have delivery info and be quick or same-day. One rule, used everywhere. */
export function isFastestAvailable(cart: readonly PricingLine[]): boolean {
  return (
    cart.length > 0 &&
    cart.every(({ product }) => {
      const delivery = product.delivery;
      return (
        !!delivery &&
        delivery.available !== false &&
        (delivery.quick === true || delivery.sameDay === true)
      );
    })
  );
}

/** A saved 'fastest' choice that is no longer possible falls back to 'standard'. */
export const resolveMethod = (
  cart: readonly PricingLine[],
  method: DeliveryMethod,
): DeliveryMethod => (method === 'fastest' && !isFastestAvailable(cart) ? 'standard' : method);

function formatEta(minutes: number): string {
  if (minutes < 60) {
    const m = Math.max(1, Math.ceil(minutes));
    return '~' + m + (m === 1 ? ' min' : ' mins');
  }
  const hours = Math.round((minutes / 60) * 10) / 10;
  return '~' + hours + (hours === 1 ? ' hr' : ' hrs');
}

/** Description for a method. Fastest uses the slowest item's estimate, because the whole order arrives together. */
export function deliveryDescription(method: DeliveryMethod, cart: readonly PricingLine[]): string {
  if (method === 'standard') return DELIVERY_METHODS.standard.description;
  const minutes = cart.flatMap(({ product }) => {
    const value = product.delivery?.minutes;
    return typeof value === 'number' && Number.isFinite(value) && value >= 0 ? [value] : [];
  });
  return isFastestAvailable(cart) && minutes.length === cart.length
    ? 'Arrives in ' + formatEta(Math.max(...minutes))
    : DELIVERY_METHODS.fastest.description;
}

export interface Pricing {
  /** The method these numbers were calculated for. */
  method: DeliveryMethod;
  count: number;
  totalMrp: number;
  mrpDiscount: number;
  subtotal: number;
  couponCode?: string;
  couponDiscount: number;
  /** What the coupon saved in total: the discount, or the delivery charge a freeship coupon waived. */
  couponSavings: number;
  /** Delivery charge before any free-delivery rule or coupon. */
  deliveryBaseCharge: number;
  deliveryCharge: number;
  deliveryFree: boolean;
  deliveryWaivedBy?: 'rule' | 'coupon';
  taxableValue: number;
  gstAmount: number;
  gstRate: number;
  grandTotal: number;
  /** MRP discount + coupon discount + any waived delivery charge. */
  totalSavings: number;
}

export interface PricingInput {
  cart: readonly PricingLine[];
  method: DeliveryMethod;
  /** The chosen payment method. Leave it empty/undefined while it is not chosen yet: prepaid is assumed (best price). */
  payment?: string;
  couponCode?: string;
}

/**
 * subtotal -> minus coupon discount -> plus delivery charge = grandTotal.
 * Product prices include GST, so gstAmount/taxableValue only break the payable amount down; they never add to it.
 *
 * Sanity checks (expected outputs):
 *   2 x ₹500 (MRP ₹600), standard, UPI    -> subtotal 1000, delivery 0 (free by rule), grandTotal 1000, gst 152.54, taxable 847.46
 *   same cart, standard, Cash on Delivery -> delivery 79, grandTotal 1079, gst 164.59, taxable 914.41
 *   same cart + SAVE10, UPI               -> couponDiscount 100, grandTotal 900
 *   1 x ₹300, standard                    -> delivery 79, grandTotal 379 (SAVE10 needs ₹499: "Add ₹199 more to use this coupon")
 *   1 x ₹300, fastest                     -> delivery 149, grandTotal 449
 *   applyCoupon(' save10 ', 5000)         -> discount 200 (10% = 500, capped at maxDiscount 200)
 *   taxableValue + gstAmount === grandTotal in paise, for every input.
 */
export function computePricing({ cart, method, payment, couponCode }: PricingInput): Pricing {
  const lines = cart.filter(({ qty }) => Number.isSafeInteger(qty) && qty > 0);
  const count = lines.reduce((sum, { qty }) => sum + qty, 0);
  const subtotalP = lines.reduce(
    (sum, { product, qty }) => sum + Math.max(0, toPaise(product.price)) * qty,
    0,
  );
  const mrpP = lines.reduce(
    (sum, { product, qty }) =>
      sum + Math.max(toPaise(product.mrp ?? 0), toPaise(product.price), 0) * qty,
    0,
  );

  const coupon = couponCode && count > 0 ? applyCoupon(couponCode, toRupees(subtotalP)) : undefined;
  const applied = coupon?.ok ? coupon : undefined;
  const couponDiscountP = Math.min(subtotalP, applied ? toPaise(applied.discount) : 0);

  const config = DELIVERY_METHODS[method];
  const prepaid = !payment || isPrepaid(payment);
  const baseP = count > 0 ? toPaise(config.charge) : 0;
  const freeByRule =
    config.freeAbove !== undefined && prepaid && subtotalP >= toPaise(config.freeAbove);
  const freeByCoupon = applied?.coupon.type === 'freeship' && config.couponWaivable;
  const deliveryWaivedBy =
    baseP > 0 ? (freeByRule ? 'rule' : freeByCoupon ? 'coupon' : undefined) : undefined;
  const deliveryP = deliveryWaivedBy ? 0 : baseP;

  const payableP = Math.max(0, subtotalP - couponDiscountP + deliveryP);
  const gstP = Math.round((payableP * DEFAULT_GST_RATE) / (100 + DEFAULT_GST_RATE));
  const waivedP = baseP - deliveryP;
  const couponSavingsP = couponDiscountP + (deliveryWaivedBy === 'coupon' ? waivedP : 0);
  const mrpDiscountP = Math.max(0, mrpP - subtotalP);

  return {
    method,
    count,
    totalMrp: toRupees(Math.max(mrpP, subtotalP)),
    mrpDiscount: toRupees(mrpDiscountP),
    subtotal: toRupees(subtotalP),
    couponCode: applied?.coupon.code,
    couponDiscount: toRupees(couponDiscountP),
    couponSavings: toRupees(couponSavingsP),
    deliveryBaseCharge: toRupees(baseP),
    deliveryCharge: toRupees(deliveryP),
    deliveryFree: count > 0 && deliveryP === 0,
    deliveryWaivedBy,
    taxableValue: toRupees(payableP - gstP),
    gstAmount: toRupees(gstP),
    gstRate: DEFAULT_GST_RATE,
    grandTotal: toRupees(payableP),
    totalSavings: toRupees(mrpDiscountP + couponDiscountP + waivedP),
  };
}
