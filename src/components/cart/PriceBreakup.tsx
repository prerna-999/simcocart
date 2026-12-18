import { money } from '@/lib/orders';
import type { Pricing } from '@/lib/pricing';

/** The price rows shared by the cart and the checkout, so both show identical numbers. */
export default function PriceBreakup({ pricing }: { pricing: Pricing }) {
  const { count, totalMrp, mrpDiscount, couponCode, couponDiscount, deliveryCharge, deliveryBaseCharge, deliveryFree, deliveryWaivedBy } = pricing;
  return (
    <div className="cart-breakup" aria-live="polite">
      <div className="cart-row"><span>Total MRP ({count} {count === 1 ? 'item' : 'items'})</span><span>{money(totalMrp)}</span></div>
      <div className="cart-row"><span>Discount on MRP</span><span className="cart-green">− {money(mrpDiscount)}</span></div>
      {couponCode && (
        <div className="cart-row">
          <span>Coupon discount ({couponCode})</span>
          {couponDiscount > 0 ? <span className="cart-green">− {money(couponDiscount)}</span> : <span className="cart-green">Free delivery</span>}
        </div>
      )}
      <div className="cart-row">
        <span>
          Delivery charge
          {deliveryFree && deliveryWaivedBy && (
            <small className="cart-row-note">{deliveryWaivedBy === 'coupon' ? 'Coupon ' + couponCode : 'Prepaid order'}</small>
          )}
        </span>
        {deliveryFree
          ? <span>{deliveryBaseCharge > 0 && <del>{money(deliveryBaseCharge)}</del>}<span className="cart-green">FREE</span></span>
          : <span>{money(deliveryCharge)}</span>}
      </div>
      <div className="cart-row cart-total"><span>Total Amount</span><span>{money(pricing.grandTotal)}</span></div>
      <details className="cart-tax">
        <summary>Tax details</summary>
        <div className="cart-row"><span>Taxable value</span><span>{money(pricing.taxableValue)}</span></div>
        <div className="cart-row"><span>GST ({pricing.gstRate}%)</span><span>{money(pricing.gstAmount)}</span></div>
        <p>Included in the price. No extra tax is added.</p>
      </details>
      {pricing.totalSavings > 0 && <p className="cart-green">You&apos;ll save {money(pricing.totalSavings)} on this order.</p>}
    </div>
  );
}
