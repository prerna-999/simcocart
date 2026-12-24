import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';

import CouponBox from '@/components/cart/CouponBox';
import DeliveryOptions from '@/components/cart/DeliveryOptions';
import PriceBreakup from '@/components/cart/PriceBreakup';
import DeliveryPreferences, {
  TIME_SLOTS,
} from '@/components/checkout/DeliveryPreferences';
import PaymentOptions, {
  type PaymentHandle,
} from '@/components/checkout/PaymentOptions';
import { PageSkeleton } from '@/components/feedback';
import { useAddresses } from '@/components/hooks/useAddresses';
import { useDelivery } from '@/components/hooks/useDelivery';
import { CartContext, useCart } from '@/components/hooks/useHeaderState';
import AddressForm from '@/components/profile/account/AddressForm';
import {
  readAddresses,
  saveAddress,
  newAddressId,
  MAX_ADDRESSES,
  validateAddress,
  type Address,
} from '@/lib/addresses';
import { clearBuyNow, readBuyNow } from '@/lib/buyNow';
import { resetCartPrefs, useCartPricing } from '@/lib/cartPrefs';
import { CART_KEY, readUserName } from '@/lib/Header';
import { money, saveOrder, toItems } from '@/lib/orders';
import type { PaymentMethod } from '@/lib/payment';
import {
  computePricing,
  deliveryDescription,
  DELIVERY_METHODS,
} from '@/lib/pricing';
import { loginHref } from '@/lib/redirect';

const steps = ['Address', 'Delivery', 'Payment', 'Review & Place order'];

function CheckoutPage({ buyNow }: { buyNow: boolean }) {
  const router = useRouter(),
    cart = useCart(),
    addresses = useAddresses();

  const [user, setUser] = useState<string | null>(),
    [picked, setPicked] = useState(''),
    [editing, setEditing] = useState<string | null>(null),
    [step, setStep] = useState(0),
    [completed, setCompleted] = useState(0);

  const [payment, setPayment] = useState<PaymentMethod>('upi'),
    [valid, setValid] = useState(false),
    [paymentLabel, setLabel] = useState(''),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(''),
    [notice, setNotice] = useState('');

  const [slot, setSlot] = useState(TIME_SLOTS[0]),
    [instructions, setInstructions] = useState('');
  const lock = useRef(false),
    placed = useRef(false),
    pay = useRef<PaymentHandle>(null),
    heading = useRef<HTMLHeadingElement>(null);

  const address =
    addresses?.find((a) => a.id === picked) ||
    addresses?.find((a) => a.isDefault) ||
    addresses?.[0];

  const delivery = useDelivery(address?.pincode || '');
  const shared = useCartPricing(payment);

  const unavailable =
    delivery.label === 'Delivery unavailable'
      ? 'Fastest delivery is unavailable for this PIN code.'
      : undefined;

  const checking =
    delivery.label === 'Checking delivery…' &&
    !!process.env.NEXT_PUBLIC_DELIVERY_ESTIMATE_URL;

  const pricing =
    unavailable && shared.pricing.method === 'fastest'
      ? computePricing({
          cart,
          method: 'standard',
          payment,
          couponCode: shared.pricing.couponCode,
        })
      : shared.pricing;

  const fastEta = /^\d+ Mins? Delivery to$/.test(delivery.label)
    ? 'Arrives in about ' +
      delivery.label.replace(/ Delivery to$/, '').toLowerCase()
    : delivery.label === 'Delivery now to'
      ? 'Delivery now'
      : deliveryDescription('fastest', cart);

  const eta =
    pricing.method === 'fastest'
      ? fastEta
      : deliveryDescription('standard', cart);

  useEffect(() => {
    const name = readUserName();
    setUser(name);

    if (!name) {
      void router.replace(loginHref(router.asPath));
      return;
    }

    try {
      const key = 'simcocart_addresses_' + name;
      const raw = localStorage.getItem(key);

      if (raw && !readAddresses().length) {
        const entries: unknown = JSON.parse(raw);

        if (Array.isArray(entries)) {
          let ok = entries.length <= MAX_ADDRESSES;

          for (const entry of entries.slice(0, MAX_ADDRESSES)) {
            if (!entry || typeof entry !== 'object') continue;

            const a = entry as Record<string, unknown>;
            const value: Address = {
              id: newAddressId(),
              label: 'Home',
              name: String(a.name || ''),
              phone: String(a.phone || ''),
              line: String(a.line || ''),
              city: String(a.city || ''),
              pincode: String(a.pincode || ''),
              isDefault: !readAddresses().length,
            };

            if (!Object.keys(validateAddress(value)).length) {
              ok = saveAddress(value) && ok;
            } else {
              ok = false;
            }
          }

          if (ok) localStorage.removeItem(key);
        }
      }
    } catch {
      /* Leave legacy data intact if migration fails. */
    }
  }, [router]);

  useEffect(() => {
    if (unavailable && shared.pricing.method === 'fastest') {
      shared.chooseMethod('standard');
      setNotice(unavailable + ' Switched to Standard Delivery.');
    }
  }, [unavailable, shared.pricing.method, shared.chooseMethod]);

  useEffect(() => {
    heading.current?.focus();
  }, [step]);

  const status = useCallback((v: boolean, l: string) => {
    setValid(v);
    setLabel(l);
  }, []);

  const addressValid =
    !!address &&
    !Object.keys(validateAddress(address)).length &&
    editing === null;

  const canContinue =
    step === 0
      ? addressValid
      : step === 1
        ? !checking
        : step === 2
          ? valid
          : addressValid && valid && !checking;

  const go = (i: number) => {
    setCompleted((c) => Math.min(c, i));
    setStep(i);
  };

  const advance = () => {
    if (!canContinue || lock.current) return;
    setCompleted((c) => Math.max(c, step + 1));
    setStep((s) => s + 1);
  };

  const confirm = async () => {
    if (
      lock.current ||
      !address ||
      !addressValid ||
      !valid ||
      checking ||
      !cart.length
    )
      return;

    lock.current = true;
    setBusy(true);
    setError('');

    const id = 'SC' + Date.now();

    try {
      const result =
        payment === 'cod'
          ? { ok: true as const, reference: '' }
          : await pay.current?.pay(id, pricing.grandTotal);

      if (!result || !result.ok) {
        throw new Error(
          result && !result.ok ? result.reason : 'Payment unavailable',
        );
      }

      saveOrder({
        id,
        at: Date.now(),
        items: toItems(cart),
        total: pricing.grandTotal,
        fast: pricing.method === 'fastest',
        payment:
          payment === 'cod'
            ? 'Cash on Delivery'
            : payment === 'upi'
              ? 'UPI'
              : payment,
        paymentLabel,
        paymentRef: result.reference || undefined,
        paymentStatus: payment === 'cod' ? 'pending_cod' : 'paid',
        address,
        addressLabel: address.label,
        deliveryMethod: pricing.method,
        eta,
        deliverySlot: timeSlot,
        deliveryInstructions: instructions.trim() || undefined,
        pricing,
        couponCode: pricing.couponCode,
        couponDiscount: pricing.couponDiscount,
        deliveryCharge: pricing.deliveryCharge,
        gstAmount: pricing.gstAmount,
      });

      placed.current = true;
      const navigation = router.replace('/order-success/' + id);
      if (buyNow) clearBuyNow();
      else {
        localStorage.removeItem(CART_KEY);
        window.dispatchEvent(new Event('cart-updated'));
      }
      resetCartPrefs();
      await navigation;
    } catch (e) {
      if (!placed.current) {
        setError(e instanceof Error ? e.message : 'Unable to place order');
        setStep(2);
      }
    } finally {
      if (!placed.current) {
        lock.current = false;
        setBusy(false);
      }
    }
  };

  if (!user || !addresses) return <PageSkeleton label="Loading checkout…" />;

  if (placed.current) {
    return (
      <Container className="py-5" role="status">
        Opening your order…
      </Container>
    );
  }

  if (!cart.length) {
    return (
      <Container className="py-5 text-center">
        Your cart is empty. <Link href="/search">Continue shopping</Link>
      </Container>
    );
  }

  const items = (
    <>
      {cart.map(({ product, qty, options }) => (
        <div key={product.slug + options} className="cart-mini">
          {product.imageUrl && <img src={product.imageUrl} alt="" />}
          <span>
            {product.title}
            <br />
            <small className="checkout-review-item-meta">
              {options ? options + ' · ' : ''}Qty: {qty}
            </small>
          </span>
          <strong>{money(product.price * qty)}</strong>
        </div>
      ))}
    </>
  );

  const addressText = address
    ? `${address.name}, ${[address.apartment, address.line, address.city, address.state].filter(Boolean).join(', ')} – ${address.pincode}, ${address.phone}`
    : 'Add an address';

  const timeSlot = pricing.method === 'fastest' ? undefined : slot;
  const summaries = [
    addressText,
    DELIVERY_METHODS[pricing.method].label +
      ' · ' +
      eta +
      ' · ' +
      money(pricing.deliveryCharge) +
      (timeSlot ? ' · Slot: ' + timeSlot : '') +
      (instructions.trim() ? ' · Note: ' + instructions.trim() : ''),
    paymentLabel,
  ];

  const action = (
    <button
      className="cart-shop w-100"
      type="button"
      disabled={!canContinue || busy}
      onClick={step === 3 ? confirm : advance}
    >
      {busy ? (
        <>
          <span className="spinner-border spinner-border-sm" /> Placing order…
        </>
      ) : step === 3 ? (
        'Place Order'
      ) : (
        'Continue'
      )}
    </button>
  );

  return (
    <Container className="cart-page checkout-page">
      <h1>Checkout</h1>

      <nav className="checkout-steps" aria-label="Checkout progress">
        {steps.map((s, i) => (
          <button
            key={s}
            disabled={busy || i > completed}
            aria-current={i === step ? 'step' : undefined}
            className={i < step ? 'is-done' : undefined}
            onClick={() => go(i)}
          >
            {i + 1}. {s}
          </button>
        ))}
      </nav>

      <div className="cart-layout">
        <div>
          {steps.map((s, i) => (
            <section
              key={s}
              className="cart-card"
              hidden={i > step && i !== 2}
              style={i === 2 && i > step ? { display: 'none' } : undefined}
            >
              <h2 ref={i === step ? heading : undefined} tabIndex={-1}>
                {s}
              </h2>

              {i < step && (
                <div className="cart-row">
                  <span>{summaries[i]}</span>
                  <button
                    className="cart-link"
                    disabled={busy}
                    onClick={() => go(i)}
                  >
                    Edit
                  </button>
                </div>
              )}

              {i === 0 && i === step && (
                <>
                  <fieldset className="cart-fieldset">
                    <legend>Saved addresses</legend>
                    {addresses.map((a) => (
                      <div
                        key={a.id}
                        className={
                          'cart-option' +
                          (a.id === address?.id ? ' active' : '')
                        }
                      >
                        <label>
                          <input
                            type="radio"
                            name="address"
                            checked={a.id === address?.id}
                            onChange={() => {
                              setPicked(a.id);
                              setNotice('');
                            }}
                          />
                          <span>
                            <strong>{a.label}</strong>
                            <br />
                            {a.name}
                            <br />
                            {[a.apartment, a.line, a.city, a.state]
                              .filter(Boolean)
                              .join(', ')}{' '}
                            – {a.pincode}
                            <br />
                            {a.phone}
                          </span>
                        </label>
                        <button
                          className="cart-link"
                          onClick={() => setEditing(a.id)}
                        >
                          Edit
                        </button>
                      </div>
                    ))}
                  </fieldset>

                  {!addresses.length && (
                    <p>Add a delivery address to continue</p>
                  )}

                  {editing !== null || !addresses.length ? (
                    <AddressForm
                      key={editing || 'new'}
                      initial={addresses.find((a) => a.id === editing)}
                      isFirst={!addresses.length}
                      defaultName={user}
                      onCancel={() => {
                        if (addresses.length) setEditing(null);
                        else void router.push('/cart');
                      }}
                      onSubmit={(values) => {
                        const id =
                          addresses.find((a) => a.id === editing)?.id ||
                          newAddressId();
                        if (!saveAddress({ ...values, id })) return false;
                        setPicked(id);
                        setEditing(null);
                        return true;
                      }}
                    />
                  ) : (
                    <button
                      className="cart-add"
                      disabled={addresses.length >= MAX_ADDRESSES}
                      onClick={() => setEditing('new')}
                    >
                      + Add new address
                    </button>
                  )}

                  {addresses.length >= MAX_ADDRESSES && (
                    <p>Maximum {MAX_ADDRESSES} addresses saved.</p>
                  )}
                </>
              )}

              {i === 1 && i === step && (
                <>
                  <DeliveryOptions
                    cart={cart}
                    method={pricing.method}
                    payment={payment}
                    couponCode={pricing.couponCode}
                    onChange={shared.chooseMethod}
                    unavailableReason={
                      unavailable ||
                      (checking ? 'Checking PIN code availability…' : undefined)
                    }
                    eta={fastEta}
                    legendHidden
                  />
                  <DeliveryPreferences
                    fastest={pricing.method === 'fastest'}
                    slot={slot}
                    instructions={instructions}
                    onSlotChange={setSlot}
                    onInstructionsChange={setInstructions}
                  />
                  <p role="status">
                    {notice || (checking ? 'Checking delivery…' : '')}
                  </p>
                  {shared.notices.map((n) => (
                    <p key={n}>{n}</p>
                  ))}
                </>
              )}

              {i === 2 && (
                <div hidden={step !== 2}>
                  {error && (
                    <div role="alert" className="cart-notice">
                      {error} Try again or change payment method.
                    </div>
                  )}
                  <PaymentOptions
                    ref={pay}
                    method={payment}
                    onChange={(m) => {
                      setPayment(m);
                      setError('');
                    }}
                    onStatus={status}
                    disabled={busy}
                  />
                </div>
              )}

              {i === 3 && step === 3 && (
                <>
                  {items}
                  {!busy && <Link href="/cart">Edit items</Link>}
                  {summaries.map((v, j) => (
                    <div className="cart-row" key={j}>
                      <span>{v}</span>
                      <button
                        className="cart-link"
                        disabled={busy}
                        onClick={() => go(j)}
                      >
                        Edit
                      </button>
                    </div>
                  ))}
                  <PriceBreakup pricing={pricing} />
                  <p>
                    By placing this order you agree to the{' '}
                    <Link href="/terms-and-conditions">
                      Terms and Conditions
                    </Link>
                    .
                  </p>
                </>
              )}

              {i === step && (
                <div className="checkout-desktop-action">{action}</div>
              )}
            </section>
          ))}
        </div>

        <aside className="cart-card cart-summary">
          <h2>Order Summary</h2>
          {items}
          <PriceBreakup pricing={pricing} />
          {!busy && (
            <>
              <CouponBox
                subtotal={pricing.subtotal}
                appliedCode={pricing.couponCode}
                savings={
                  pricing.couponDiscount ||
                  (pricing.deliveryWaivedBy === 'coupon'
                    ? pricing.deliveryBaseCharge
                    : 0)
                }
                onApply={shared.applyCode}
                onRemove={shared.removeCoupon}
              />
              <Link className="back-btn" href="/cart">
                ← Back to cart
              </Link>
            </>
          )}
        </aside>
      </div>

      <div className="checkout-mobile-action">
        <strong>{money(pricing.grandTotal)}</strong>
        {action}
      </div>
    </Container>
  );
}

export default function CheckoutRoute() {
  const router = useRouter();
  const cart = useCart();
  const buyNow = router.query.buyNow === '1';
  const [lines, setLines] = useState<typeof cart>();
  useEffect(() => {
    if (router.isReady) setLines(buyNow ? readBuyNow() : []);
  }, [router.isReady, buyNow]);
  if (!lines) return <PageSkeleton label="Loading checkout…" />;
  return (
    <CartContext.Provider value={buyNow ? lines : cart}>
      <CheckoutPage buyNow={buyNow} />
    </CartContext.Provider>
  );
}