import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useCart } from '@/components/hooks/useHeaderState';
import {
  FASTEST_UNAVAILABLE_REASON,
  applyCoupon,
  computePricing,
  isFastestAvailable,
  resolveMethod,
  type DeliveryMethod,
} from '@/lib/pricing';

// Demo store (browser only). Replace with API calls when the backend is ready.
export const CART_PREFS_KEY = 'simcocart_cart_prefs';
const EVENT = 'cart-prefs-updated';

export type CartPrefs = { method: DeliveryMethod; couponCode?: string };
const DEFAULT_PREFS: CartPrefs = { method: 'standard' };

const isMethod = (value: unknown): value is DeliveryMethod =>
  value === 'standard' || value === 'fastest';
const cleanCode = (value: unknown) => {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return /^[A-Z0-9_-]{1,32}$/.test(code) ? code : undefined;
};
const toPrefs = (value: unknown): CartPrefs => {
  const saved =
    typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {};
  return {
    method: isMethod(saved.method) ? saved.method : 'standard',
    couponCode: cleanCode(saved.couponCode),
  };
};

export function readCartPrefs(): CartPrefs {
  try {
    return toPrefs(JSON.parse(localStorage.getItem(CART_PREFS_KEY) || 'null'));
  } catch {
    return DEFAULT_PREFS;
  }
}

function writeCartPrefs(next: CartPrefs) {
  try {
    localStorage.setItem(CART_PREFS_KEY, JSON.stringify(next));
  } catch {
    /* Storage is blocked: the choice lasts for this visit only. */
  }
  // The event carries the new value, so open pages update even when storage is blocked.
  try {
    window.dispatchEvent(new CustomEvent(EVENT, { detail: next }));
  } catch {
    /* Not in a browser. */
  }
}

export const setDeliveryMethod = (method: DeliveryMethod) =>
  writeCartPrefs({ ...readCartPrefs(), method });
export const setCartCoupon = (couponCode?: string) =>
  writeCartPrefs({ ...readCartPrefs(), couponCode: cleanCode(couponCode) });
/** Used when the order is confirmed or the cart is cleared. */
export const resetCartPrefs = () => writeCartPrefs(DEFAULT_PREFS);

/** Saved delivery method + coupon. Read after mount (SSR safe), kept in sync across pages and tabs. */
export function useCartPrefs() {
  const [state, setState] = useState<{ prefs: CartPrefs; ready: boolean }>({
    prefs: DEFAULT_PREFS,
    ready: false,
  });
  useEffect(() => {
    const sync = (event?: Event) => {
      if (event instanceof StorageEvent && event.key && event.key !== CART_PREFS_KEY) return;
      const prefs = event instanceof CustomEvent ? toPrefs(event.detail) : readCartPrefs();
      setState({ prefs, ready: true });
    };
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return { ...state.prefs, ready: state.ready };
}

/**
 * Cart + saved choices -> ONE pricing object. Cart and Checkout both use this hook.
 * It also drops a coupon / falls back from Fastest when they stop being valid, and reports why in `notices`.
 * `payment`: pass the chosen payment method at checkout; leave it undefined in the cart.
 */
export function useCartPricing(payment?: string) {
  const cart = useCart();
  const { method: savedMethod, couponCode: savedCoupon, ready } = useCartPrefs();
  const [notices, setNotices] = useState<string[]>([]);
  const hadItems = useRef(false);

  const method = resolveMethod(cart, savedMethod);
  const pricing = useMemo(
    () => computePricing({ cart, method, payment, couponCode: savedCoupon }),
    [cart, method, payment, savedCoupon],
  );
  const fastestAvailable = useMemo(() => isFastestAvailable(cart), [cart]);
  const subtotal = useMemo(() => computePricing({ cart, method: 'standard' }).subtotal, [cart]);

  useEffect(() => {
    if (!ready) return;
    // The cart is [] until it has loaded, so only react to a cart that had items and is now empty.
    if (!cart.length) {
      if (hadItems.current) {
        hadItems.current = false;
        resetCartPrefs();
      }
      return;
    }
    hadItems.current = true;
    const added: string[] = [];
    if (savedMethod === 'fastest' && !fastestAvailable) {
      setDeliveryMethod('standard');
      added.push(FASTEST_UNAVAILABLE_REASON + '. Switched to Standard Delivery.');
    }
    if (savedCoupon) {
      const result = applyCoupon(savedCoupon, subtotal);
      if (!result.ok) {
        setCartCoupon(undefined);
        added.push('Coupon ' + savedCoupon + ' removed: ' + result.reason);
      }
    }
    if (added.length) setNotices((current) => [...current, ...added]);
  }, [ready, cart, savedMethod, savedCoupon, fastestAvailable, subtotal]);

  const chooseMethod = useCallback((next: DeliveryMethod) => {
    setNotices([]);
    setDeliveryMethod(next);
  }, []);
  const applyCode = useCallback((code: string) => {
    setNotices([]);
    setCartCoupon(code);
  }, []);
  const removeCoupon = useCallback(() => setCartCoupon(undefined), []);
  const dismissNotices = useCallback(() => setNotices([]), []);

  return {
    cart,
    pricing,
    method,
    fastestAvailable,
    notices,
    chooseMethod,
    applyCode,
    removeCoupon,
    dismissNotices,
  };
}
