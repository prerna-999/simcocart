import StarRating from './StarRating';
import type { Review } from '@/lib/reviews';

// Review text is rendered as plain text (React escapes it); never use dangerouslySetInnerHTML here.
export default function ReviewCard({ review }: { review: Review }) {
  const date = review.at > 0
    ? new Date(review.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';
  return (
    <article className="product-detail-review-card">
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
      {review.verified && <span className="product-detail-verified-badge">Verified purchase</span>}
    </article>
  );
}
