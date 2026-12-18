import { useId, useRef, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { money } from '@/lib/orders';
import { COUPONS, applyCoupon } from '@/lib/pricing';

type Props = {
  subtotal: number;
  appliedCode?: string;
  /** What the applied coupon saved (discount, or the delivery charge it waived). */
  savings: number;
  onApply: (code: string) => void;
  onRemove: () => void;
};

export default function CouponBox({ subtotal, appliedCode, savings, onApply, onRemove }: Props) {
  const id = useId();
  const inputId = id + '-input';
  const errorId = id + '-error';
  const listId = id + '-list';
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  const [error, setError] = useState('');
  const [showList, setShowList] = useState(false);
  const [removed, setRemoved] = useState('');

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = applyCoupon(text, subtotal);
    if (!result.ok) { setError(result.reason); return; }
    setError('');
    setText('');
    setRemoved('');
    setShowList(false);
    onApply(result.coupon.code);
  };
  const remove = () => {
    setRemoved('Coupon ' + appliedCode + ' removed');
    onRemove();
  };

  return (
    <div className="cart-coupon">
      {/* Always mounted, so screen readers announce a coupon being applied or removed. */}
      <div role="status">
        {appliedCode ? (
          <div className="cart-coupon-applied">
            <span>
              <strong>{appliedCode}</strong> applied{savings > 0 ? ' — you saved ' + money(savings) : ' — delivery is already free'}
            </span>
            <button type="button" className="cart-link" onClick={remove}>Remove</button>
          </div>
        ) : removed && <span className="visually-hidden">{removed}</span>}
      </div>
      {!appliedCode && (
        <>
          <label htmlFor={inputId} className="cart-coupon-label">Coupon code</label>
          <form className="cart-coupon-form" onSubmit={submit}>
            <input id={inputId} ref={inputRef} type="text" className="cart-coupon-input" value={text} placeholder="Enter coupon code"
              autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={32}
              aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}
              onChange={(event: ChangeEvent<HTMLInputElement>) => { setText(event.target.value); setError(''); }} />
            <button type="submit" className="cart-coupon-apply" disabled={!text.trim()}>Apply</button>
          </form>
          {error && <p id={errorId} role="alert" className="cart-coupon-error">{error}</p>}
          <button type="button" className="cart-link cart-coupon-toggle" aria-expanded={showList} aria-controls={listId}
            onClick={() => setShowList(open => !open)}>
            Available coupons
          </button>
          {showList && (
            <ul id={listId} className="cart-coupon-list">
              {COUPONS.map(coupon => (
                <li key={coupon.code}>
                  <button type="button" className="cart-coupon-item" onClick={() => { setText(coupon.code); setError(''); inputRef.current?.focus(); }}>
                    <strong>{coupon.code}</strong>
                    <span>{coupon.description}{coupon.minSubtotal > 0 && ' (min. ' + money(coupon.minSubtotal) + ')'}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </div>
  );
}
