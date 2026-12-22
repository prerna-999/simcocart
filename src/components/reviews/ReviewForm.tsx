import { useEffect, useId, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import Link from 'next/link';
import StarPicker from './StarPicker';
import { useUser } from '@/components/hooks/useHeaderState';
import { submitReview, submitReviewPhotos } from '@/components/hooks/useReviews';
import PhotoPicker from './PhotoPicker';
import PhotoThumbs from './PhotoViewer';
import { MAX_REVIEW_PHOTOS, readReviewPhotos } from '@/lib/reviewPhotos';
import { compressImage } from '@/lib/returnPhotos';
import { MAX_SELLER_TAGS, REVIEW_RULES, SELLER_TAGS, getUserReview, hasDeliveredOrder, hasDeliveredOrderFromSeller, newReviewId, validateReviewInput } from '@/lib/reviews';
import type { Review, ReviewTarget } from '@/lib/reviews';
import { useLoginHref } from '@/components/hooks/useLoginHref';

type Props = {
  targetType: ReviewTarget;
  targetId: string;
  onSaved?: (review: Review, photoError?: string) => void; // photoError: review saved, photos not
  onCancel?: () => void;
  existing?: Review; // the user's current review: opens the form in edit mode
  verifyProductSlug?: string; // product reviews: verified = delivered order with this product
  verifySlugs?: string[]; // seller reviews: verified = delivered order with any of these products
  verified?: boolean; // already known to be a verified purchase (Order Details)
  orderId?: string;
  autoFocus?: boolean; // scroll to the form and focus its heading when it opens
};

export default function ReviewForm({ targetType, targetId, onSaved, onCancel, existing, verifyProductSlug, verifySlugs, verified, orderId, autoFocus }: Props) {
  const uid = useId();
  const user = useUser();
  const loginLink = useLoginHref('#reviews');
  const isSeller = targetType === 'seller';
  const heading = useRef<HTMLHeadingElement>(null);
  const [rating, setRating] = useState(existing?.rating ?? 0);
  const [title, setTitle] = useState(existing?.title ?? '');
  const [text, setText] = useState(existing?.text ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [failed, setFailed] = useState(false);
  const errors = submitted ? validateReviewInput({ rating, title, text }) : {};

  const [tags, setTags] = useState<string[]>(existing?.tags ?? []);
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [photoNote, setPhotoNote] = useState('');
  const [saveNote, setSaveNote] = useState('');
  const seeded = useRef('');
  const stamp = existing ? existing.id + ':' + (existing.updatedAt ?? 0) : '';

  // Fill the form when the saved review arrives or changes elsewhere; clear it if it is deleted.
  useEffect(() => {
    if (seeded.current === stamp) return;
    seeded.current = stamp;
    setRating(existing?.rating ?? 0); setTitle(existing?.title ?? ''); setText(existing?.text ?? '');
    setTags(existing?.tags ?? []); setPhotoNote('');
    setPhotos(existing && !isSeller ? readReviewPhotos(existing.id) : []);
    if (!existing) setSubmitted(false);
  }, [stamp, existing, isSeller]);

  useEffect(() => {
    if (autoFocus) { heading.current?.focus(); heading.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }); }
  }, [autoFocus]);

  const touch = () => { setMessage(''); setFailed(false); setSaveNote(''); };

  const addPhotos = async (files: File[]) => {
    touch();
    setBusy(true);
    const room = MAX_REVIEW_PHOTOS - photos.length;
    const results = await Promise.allSettled(files.slice(0, room).map(compressImage));
    const added = results.flatMap(r => r.status === 'fulfilled' ? [r.value] : []);
    const bad = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
    setPhotos(old => [...old, ...added].slice(0, MAX_REVIEW_PHOTOS));
    setPhotoNote([files.length > room ? 'You can add up to 4 photos.' : '', bad ? (bad.reason instanceof Error ? bad.reason.message : 'Could not add this photo.') : ''].filter(Boolean).join(' '));
    setBusy(false);
  };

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
    if (!user || busy) return;
    const prior = existing ?? getUserReview(targetType, targetId, user);
    const saved = submitReview({
      id: prior?.id ?? newReviewId(), targetType, targetId, rating,
      title: isSeller ? undefined : title.trim() || undefined, text: text.trim(), author: user,
      at: prior?.at || Date.now(), updatedAt: prior ? Date.now() : undefined,
      verified: !!prior?.verified || !!verified || (isSeller
        ? hasDeliveredOrderFromSeller(verifySlugs ?? [])
        : !!verifyProductSlug && hasDeliveredOrder(verifyProductSlug)),
      tags: isSeller ? tags : undefined, photoCount: prior?.photoCount, orderId: prior?.orderId ?? orderId,
    });
    if (!saved) { setFailed(true); return; }
    seeded.current = saved.id + ':' + (saved.updatedAt ?? 0); // keep what is on screen
    let photoError: string | undefined;
    if (!isSeller) {
      try { submitReviewPhotos(saved.id, photos); }
      catch (error) { photoError = error instanceof Error ? error.message : 'Could not save photos.'; }
    }
    setSaveNote(photoError ? 'Your review is saved, but the photos are not. ' + photoError : '');
    setMessage(prior ? 'Your review was updated.' : 'Thanks! Your review is posted.');
    onSaved?.(saved, photoError);
  };

  if (!user) {
    return (
      <div className="product-detail-review-form">
        <p>Please log in to {isSeller ? 'rate this seller' : 'write a review'}. <Link href={loginLink}>Log in</Link></p>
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
      {isSeller ? (
        <fieldset className="product-detail-tags">
          <legend>Tags (optional). Choose up to 4</legend>
          {SELLER_TAGS.map(tag => {
            const on = tags.includes(tag);
            return (
              <button key={tag} type="button" className="product-detail-tag" aria-pressed={on} disabled={!on && tags.length >= MAX_SELLER_TAGS}
                onClick={() => { touch(); setTags(old => on ? old.filter(t => t !== tag) : [...old, tag]); }}>{tag}</button>
            );
          })}
        </fieldset>
      ) : (
        <div className="product-detail-form-field">
          <span id={uid + '-photos-label'}>Add photos (optional)</span>
          <PhotoPicker id={uid + '-photos'} count={photos.length} busy={busy} invalid={!!photoNote}
            describedBy={uid + '-photos-hint' + (photoNote ? ' ' + uid + '-photos-error' : '')} onFiles={files => void addPhotos(files)}
            className="product-detail-drop" hintClassName="product-detail-char-count" title="Drop photos here or browse" inputLabel="Choose review photos" />
          <p id={uid + '-photos-error'} role="alert" className="product-detail-form-error">{photoNote}</p>
          <PhotoThumbs photos={photos} label="Review photo" suffix={' by ' + user}
            onRemove={index => { touch(); setPhotoNote(''); setPhotos(old => old.filter((_, i) => i !== index)); }} />
        </div>
      )}
      <div className="product-detail-form-actions">
        <button type="submit" className="product-detail-review-action" disabled={busy}>
          {existing ? 'Update review' : isSeller ? 'Submit rating' : 'Submit review'}
        </button>
        {onCancel && <button type="button" className="product-detail-review-more" onClick={onCancel}>{existing ? 'Cancel' : 'Close'}</button>}
      </div>
      {message && <p role="status" className="product-detail-form-success">{message}</p>}
      {saveNote && <p role="alert" className="product-detail-form-error">{saveNote}</p>}
      {failed && <p role="alert" className="product-detail-form-error">Could not save your review. Please enable browser storage and try again.</p>}
    </form>
  );
}
