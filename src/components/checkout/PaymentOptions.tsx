import { forwardRef, useEffect, useImperativeHandle, useState } from 'react';
import {
  paymentProvider,
  validateUpiId,
  validateCardNumber,
  validateCardName,
  validateExpiry,
  validateCvv,
  type PaymentMethod,
  type PaymentResult,
} from '@/lib/payment';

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
  const [upi, U] = useState('');
  const [number, N] = useState('');
  const [name, A] = useState('');
  const [expiry, E] = useState('');
  const [cvv, C] = useState('');
  const [wallet, W] = useState('Paytm');
  const [touched, T] = useState<Record<string, boolean>>({});

  const brand = /^3[47]/.test(number)
    ? 'Amex'
    : /^4/.test(number)
      ? 'Visa'
      : /^5[1-5]/.test(number)
        ? 'Mastercard'
        : 'Card';

  const valid =
    method === 'upi'
      ? validateUpiId(upi)
      : method === 'card'
        ? validateCardNumber(number) &&
          validateCardName(name) &&
          validateExpiry(expiry) &&
          validateCvv(cvv, brand === 'Amex')
        : true;

  const label =
    method === 'upi'
      ? 'UPI: ' + upi.slice(0, 2) + '***@' + (upi.split('@')[1] || '')
      : method === 'card'
        ? brand + ' •••• ' + number.slice(-4)
        : method === 'wallet'
          ? wallet + ' wallet'
          : labels.cod;

  useEffect(() => {
    onStatus(valid, label);
  }, [valid, label, onStatus]);

  useEffect(() => {
    if (method !== 'card') {
      N('');
      A('');
      E('');
      C('');
    }
  }, [method]);

  useImperativeHandle(ref, () => ({
    async pay(id, amount) {
      try {
        return await paymentProvider.pay({
          orderId: id,
          amount,
          method,
          details: { upi, number, name, expiry, cvv, wallet },
        });
      } finally {
        N('');
        A('');
        E('');
        C('');
      }
    },
  }));

  const field = (
    id: string,
    title: string,
    value: string,
    set: (v: string) => void,
    ok: boolean,
    autoComplete: string,
    placeholder: string,
    mode: 'text' | 'numeric' = 'text',
    password = false,
    maxLength?: number,
  ) => (
    <label className="checkout-field">
      {title}
      <input
        id={id}
        value={value}
        onChange={(e) => set(e.target.value)}
        onBlur={() => T((t) => ({ ...t, [id]: true }))}
        autoComplete={autoComplete}
        placeholder={placeholder}
        inputMode={mode}
        type={password ? 'password' : 'text'}
        maxLength={maxLength}
        aria-invalid={!!touched[id] && !ok}
        aria-describedby={id + '-error'}
      />
      <small id={id + '-error'} role="status">
        {touched[id] && !ok ? 'Enter a valid ' + title.toLowerCase() : ''}
      </small>
    </label>
  );

  return (
    <fieldset disabled={disabled} className="cart-fieldset">
      <legend>Payment method</legend>
      <p>Demo mode: no money is charged.</p>

      {(Object.keys(labels) as PaymentMethod[]).map((m) => (
        <div key={m}>
          <label className={'cart-option' + (method === m ? ' active' : '')}>
            <input
              type="radio"
              name="payment"
              checked={method === m}
              onChange={() => onChange(m)}
            />
            {labels[m]}
          </label>

          {method === m && (
            <div className="checkout-payment-fields">
              {m === 'upi' && (
                <>
                  {field('upi', 'UPI ID', upi, U, validateUpiId(upi), 'off', 'name@bank')}
                  <small>Enter your UPI ID. Use fail@upi to test a decline.</small>
                </>
              )}

              {m === 'card' && (
                <>
                  {field(
                    'card-number',
                    'Card number',
                    number,
                    (v) =>
                      N(
                        v
                          .replace(/\D/g, '')
                          .slice(0, 19)
                          .replace(/(.{4})/g, '$1 ')
                          .trim(),
                      ),
                    validateCardNumber(number),
                    'cc-number',
                    '4242 4242 4242 4242',
                    'numeric',
                  )}
                  <small>{brand}</small>
                  {field(
                    'card-name',
                    'Name on card',
                    name,
                    A,
                    validateCardName(name),
                    'cc-name',
                    'Full name',
                  )}
                  {field(
                    'expiry',
                    'Expiry',
                    expiry,
                    (v) => {
                      const d = v.replace(/\D/g, '').slice(0, 4);
                      E(d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d);
                    },
                    validateExpiry(expiry),
                    'cc-exp',
                    'MM/YY',
                    'numeric',
                  )}
                  {field(
                    'cvv',
                    'CVV',
                    cvv,
                    (v) => C(v.replace(/\D/g, '').slice(0, 4)),
                    validateCvv(cvv, brand === 'Amex'),
                    'cc-csc',
                    'CVV',
                    'numeric',
                    true,
                    4,
                  )}
                </>
              )}

              {m === 'wallet' && (
                <fieldset>
                  <legend>Choose wallet</legend>
                  {['Paytm', 'PhonePe', 'Amazon Pay', 'Mobikwik'].map((w) => (
                    <label className="cart-option" key={w}>
                      <input
                        type="radio"
                        name="wallet"
                        checked={wallet === w}
                        onChange={() => W(w)}
                      />
                      {w}
                    </label>
                  ))}
                </fieldset>
              )}

              {m === 'cod' && <p>Pay when your order arrives.</p>}
            </div>
          )}
        </div>
      ))}
    </fieldset>
  );
});