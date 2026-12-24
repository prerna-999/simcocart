import { forwardRef, useEffect, useImperativeHandle } from 'react';
import { paymentProvider, type PaymentMethod, type PaymentResult } from '@/lib/payment';

export type PaymentHandle = {
  pay: (id: string, amount: number) => Promise<PaymentResult>;
};

export const labels: Record<PaymentMethod, string> = {
  upi: 'UPI',
  card: 'Credit/Debit Card',
  wallet: 'Wallets',
  cod: 'Cash on Delivery',
};

export default forwardRef<
  PaymentHandle,
  {
    method: PaymentMethod;
    onChange: (m: PaymentMethod) => void;
    onStatus: (valid: boolean, label: string) => void;
    disabled: boolean;
  }
>(function PaymentOptions({ method, onChange, onStatus, disabled }, ref) {
  // UPI, card and wallet details are entered inside the Razorpay popup.
  useEffect(() => {
    onStatus(true, labels[method]);
  }, [method, onStatus]);

  useImperativeHandle(ref, () => ({
    pay: (id, amount) => paymentProvider.pay({ orderId: id, amount, method, details: {} }),
  }));

  return (
    <fieldset disabled={disabled} className="cart-fieldset">
      <legend>Payment method</legend>

      {(Object.keys(labels) as PaymentMethod[]).map((m) => (
        <div key={m}>
          <label className={'cart-option' + (method === m ? ' active' : '')}>
            <input type="radio" name="payment" checked={method === m} onChange={() => onChange(m)} />
            {labels[m]}
          </label>

          {method === m && m === 'cod' && (
            <div className="checkout-payment-fields">
              <p>Pay when your order arrives.</p>
            </div>
          )}
        </div>
      ))}
    </fieldset>
  );
});
