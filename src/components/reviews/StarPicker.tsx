import { useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';

type Props = {
  value: number;
  onChange: (value: number) => void;
  label: string;
  id?: string;
  describedBy?: string;
  invalid?: boolean;
};

/** radiogroup of 5 star buttons: arrow keys / Home / End move and select, Tab enters and leaves the group. */
export default function StarPicker({ value, onChange, label, id, describedBy, invalid }: Props) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const [hover, setHover] = useState(0);
  const shown = hover || value;

  const select = (star: number) => {
    const next = Math.max(1, Math.min(5, star));
    onChange(next);
    buttons.current[next - 1]?.focus();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, star: number) => {
    switch (event.key) {
      case 'ArrowRight': case 'ArrowUp': event.preventDefault(); select(star + 1); break;
      case 'ArrowLeft': case 'ArrowDown': event.preventDefault(); select(star - 1); break;
      case 'Home': event.preventDefault(); select(1); break;
      case 'End': event.preventDefault(); select(5); break;
    }
  };

  return (
    <div id={id} className="product-detail-star-picker" role="radiogroup" aria-label={label}
      aria-describedby={describedBy} aria-invalid={invalid || undefined} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map(star => (
        <button key={star} type="button" role="radio" aria-checked={value === star}
          aria-label={star + ' out of 5 stars'} tabIndex={value === star || (!value && star === 1) ? 0 : -1}
          ref={element => { buttons.current[star - 1] = element; }}
          className={star <= shown ? 'is-filled' : undefined}
          onMouseEnter={() => setHover(star)} onClick={() => onChange(star)} onKeyDown={event => onKeyDown(event, star)}>
          <span aria-hidden="true">{star <= shown ? '★' : '☆'}</span>
        </button>
      ))}
    </div>
  );
}
