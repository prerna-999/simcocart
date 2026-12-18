import { useMemo } from 'react';
import { money } from '@/lib/orders';
import {
  DELIVERY_METHODS, FASTEST_UNAVAILABLE_REASON, computePricing, deliveryDescription, isFastestAvailable,
  type DeliveryMethod, type PricingLine,
} from '@/lib/pricing';

type Props = {
  cart: readonly PricingLine[];
  method: DeliveryMethod;
  onChange: (method: DeliveryMethod) => void;
  payment?: string;
  couponCode?: string;
  /** Checkout already has an "Shipping Method" heading, so the legend can be read by screen readers only. */
  legendHidden?: boolean;
  unavailableReason?: string; eta?: string;
};

const METHODS: DeliveryMethod[] = ['standard', 'fastest'];

export default function DeliveryOptions({ cart, method, onChange, payment, couponCode, legendHidden, unavailableReason, eta }: Props) {
  const fastestAvailable = useMemo(() => isFastestAvailable(cart), [cart]);
  const quotes = useMemo(() => ({
    standard: computePricing({ cart, method: 'standard', payment, couponCode }),
    fastest: computePricing({ cart, method: 'fastest', payment, couponCode }),
  }), [cart, payment, couponCode]);

  return (
    <fieldset className="cart-fieldset">
      <legend className={legendHidden ? 'visually-hidden' : undefined}>Delivery option</legend>
      {METHODS.map(item => {
        const disabled = item === 'fastest' && (!fastestAvailable || !!unavailableReason);
        const quote = quotes[item];
        const noteId = 'cart-delivery-' + item + '-note';
        return (
          <label key={item} className={'cart-option' + (method === item && !disabled ? ' active' : '') + (disabled ? ' cart-option-disabled' : '')}>
            <input type="radio" name="cart-delivery-method" value={item} checked={method === item && !disabled} disabled={disabled}
              aria-describedby={noteId} onChange={() => onChange(item)} />
            <span className="cart-option-text">
              <strong>{DELIVERY_METHODS[item].label}</strong>
              <span id={noteId} className="cart-option-note">{disabled ? (unavailableReason || FASTEST_UNAVAILABLE_REASON) : item === 'fastest' && eta ? eta : deliveryDescription(item, cart)}</span>
            </span>
            <span className="cart-option-price">
              {quote.deliveryFree
                ? <>{quote.deliveryBaseCharge > 0 && <del>{money(quote.deliveryBaseCharge)}</del>}<span className="cart-green">FREE</span></>
                : money(quote.deliveryCharge)}
            </span>
          </label>
        );
      })}
    </fieldset>
  );
}
