import { useEffect, useRef } from 'react';
import StarRating from './StarRating';
import type { Review } from '@/lib/reviews';

// Review text is rendered as plain text (React escapes it); never use dangerouslySetInnerHTML here.
type Props = { review: Review; isOwn?: boolean; onEdit?: () => void; onDelete?: () => void; focusEdit?: boolean };

const format = (at: number) => new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function ReviewCard({ review, isOwn, onEdit, onDelete, focusEdit }: Props) {
  const editButton = useRef<HTMLButtonElement>(null);
  useEffect(() => { if (focusEdit) editButton.current?.focus(); }, [focusEdit]);
  const date = review.at > 0 ? format(review.at) : '';
  return (
    <article className="product-detail-review-card">
      {isOwn && <span className="product-detail-review-own">Your review</span>}
      <div className="product-detail-review-author">
        <span className="product-detail-review-avatar" aria-hidden="true">{review.author.trim().charAt(0).toUpperCase()}</span>
        <strong>{review.author}</strong>
      </div>
      <div className="product-detail-review-meta">
        <StarRating value={review.rating} />
        {date && <time className="product-detail-review-date" dateTime={new Date(review.at).toISOString()}>{date}</time>}
      </div>
      {review.title && <strong className="product-detail-review-title">{review.title}</strong>}
      <p>{review.text}</p>
      {review.updatedAt && <small className="product-detail-review-date">Edited on {format(review.updatedAt)}</small>}
      {review.verified && <span className="product-detail-verified-badge">Verified purchase</span>}
      {isOwn && (
        <div className="product-detail-review-own-actions">
          <button ref={editButton} type="button" className="product-detail-review-more" aria-label="Edit your review" onClick={onEdit}>Edit</button>
          <button type="button" className="product-detail-review-more" aria-label="Delete your review" onClick={onDelete}>Delete</button>
        </div>
      )}
    </article>
  );
}
