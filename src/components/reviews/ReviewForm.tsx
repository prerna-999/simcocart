import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import StarPicker from './StarPicker';
import { useUser } from '@/components/hooks/useHeaderState';
import { submitReview } from '@/components/hooks/useReviews';
import { REVIEW_RULES, getUserReview, hasDeliveredOrder, newReviewId, validateReviewInput } from '@/lib/reviews';
import type { Review, ReviewTarget } from '@/lib/reviews';

type Props = {
  targetType: ReviewTarget;
  targetId: string;
  onSaved?: (review: Review) => void;
  onCancel?: () => void;
  existing?: Review; // the user's current review: opens the form in edit mode
  verifyProductSlug?: string; // verified = user has a delivered order with this product
  autoFocus?: boolean; // scroll to the form and focus its heading when it opens
};

export default function ReviewForm({ targetType, targetId, onSaved, onCancel, existing, verifyProductSlug, autoFocus }: Props) {
  const uid = useId();
  const user = useUser();
  const isSeller = targetType === 'seller';
  const heading = useRef<HTMLHeadingElement>(null);
  const seeded = useRef(existing?.id ?? '');
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [text, setText] = useState(existing?.text ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const errors = submitted ? validateReviewInput({ rating, title, text }) : {};

  // The saved review is read from storage after mount, so fill the fields once it arrives.
  useEffect(() => {
    if (!existing || seeded.current === existing.id) return;
    seeded.current = existing.id;
    setRating(existing.rating); setTitle(existing.title ?? ''); setText(existing.text);
  }, [existing]);

  useEffect(() => {
    if (autoFocus) { heading.current?.focus(); heading.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }, [autoFocus]);

  const touch = () => { setMessage(''); setFailed(false); };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    touch();
    const found = validateReviewInput({ rating, title, text });
    if (Object.keys(found).length) {
      const field = found.rating ? document.getElementById(uid + '-rating')?.querySelector('button') : document.getElementById(found.title ? uid + '-title' : uid + '-text');
      (field as HTMLElement | null | undefined)?.focus();
      return;
    }
    if (!user) return;
    const prior = existing ?? getUserReview(targetType, targetId, user);
    const saved = submitReview({
      id: prior?.id ?? newReviewId(), targetType, targetId, rating,
      title: isSeller ? undefined : title.trim() || undefined, text: text.trim(), author: user,
      at: prior?.at || Date.now(), updatedAt: prior ? Date.now() : undefined,
      verified: !!prior?.verified || (verifyProductSlug ? hasDeliveredOrder(verifyProductSlug) : false),
    });
    if (!saved) { setFailed(true); return; }
    setMessage(prior ? 'Your review was updated.' : 'Thanks! Your review is posted.');
    onSaved?.(saved);
  };

  if (!user) {
    return (
      <div className="product-detail-review-form">
        <p>Please log in to {isSeller ? 'rate this seller' : 'write a review'}. <Link href="/profile">Log in</Link></p>
      </div>
    );
  }

  const ids = { rating: uid + '-rating-error', title: uid + '-title-error', text: uid + '-text-error', count: uid + '-text-count' };
  return (
    <form className="product-detail-review-form" onSubmit={submit} noValidate aria-labelledby={uid + '-heading'}>
      <h3 id={uid + '-heading'} ref={heading} tabIndex={-1}>
        {existing ? 'Update your review' : isSeller ? 'Rate this seller' : 'Write a review'}
      </h3>
      <div className="product-detail-form-field">
        <span id={uid + '-rating-label'}>Your rating</span>
        <StarPicker id={uid + '-rating'} value={rating} onChange={value => { setRating(value); touch(); }}
          label={isSeller ? 'Rate this seller' : 'Rate this product'} invalid={!!errors.rating}
          describedBy={errors.rating ? ids.rating : undefined} />
        {errors.rating && <p id={ids.rating} className="product-detail-form-error">{errors.rating}</p>}
      </div>
      {!isSeller && (
        <div className="product-detail-form-field">
          <label htmlFor={uid + '-title'}>Title (optional)</label>
          <input id={uid + '-title'} type="text" value={title} maxLength={REVIEW_RULES.titleMax}
            onChange={event => { setTitle(event.target.value); touch(); }}
            aria-invalid={!!errors.title || undefined} aria-describedby={errors.title ? ids.title : undefined} />
          {errors.title && <p id={ids.title} className="product-detail-form-error">{errors.title}</p>}
        </div>
      )}
      <div className="product-detail-form-field">
        <label htmlFor={uid + '-text'}>{isSeller ? 'Your comment' : 'Your review'}</label>
        <textarea id={uid + '-text'} rows={isSeller ? 3 : 5} value={text}
          onChange={event => { setText(event.target.value); touch(); }}
          aria-invalid={!!errors.text || undefined} aria-describedby={(errors.text ? ids.text + ' ' : '') + ids.count} />
        <div className="product-detail-form-footer">
          {errors.text ? <p id={ids.text} className="product-detail-form-error">{errors.text}</p> : <span />}
          <span id={ids.count} className={'product-detail-char-count' + (text.length > REVIEW_RULES.textMax ? ' is-over' : '')}>
            {text.length}/{REVIEW_RULES.textMax}
          </span>
        </div>
      </div>
      <div className="product-detail-form-actions">
        <button type="submit" className="product-detail-review-action">
          {existing ? 'Update review' : isSeller ? 'Submit rating' : 'Submit review'}
        </button>
        {onCancel && <button type="button" className="product-detail-review-more" onClick={onCancel}>{existing ? 'Cancel' : 'Close'}</button>}
      </div>
      {message && <p role="status" className="product-detail-form-success">{message}</p>}
      {failed && <p role="alert" className="product-detail-form-error">Could not save your review. Please enable browser storage and try again.</p>}
    </form>
  );
}
