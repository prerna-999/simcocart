import { useId, useMemo, useState } from 'react';
import DeleteReviewModal from './DeleteReviewModal';
import ReviewCard from './ReviewCard';
import ReviewForm from './ReviewForm';
import { useUser } from '@/components/hooks/useHeaderState';
import { removeReview, useReviewPhotos } from '@/components/hooks/useReviews';
import { isOwnReview } from '@/lib/reviews';
import type { Review } from '@/lib/reviews';

type Sort = 'newest' | 'highest' | 'lowest';
const compare: Record<Sort, (a: Review, b: Review) => number> = {
  newest: (a, b) => b.at - a.at,
  highest: (a, b) => b.rating - a.rating || b.at - a.at,
  lowest: (a, b) => a.rating - b.rating || b.at - a.at,
};

type Props = { reviews: Review[]; pageSize?: number; emptyText?: string; verifyProductSlug?: string; verifySlugs?: string[] };

export default function ReviewList({ reviews, pageSize = 5, emptyText = 'No reviews yet. Be the first to review this product.', verifyProductSlug, verifySlugs }: Props) {
  const selectId = useId();
  const [sort, setSort] = useState<Sort>('newest');
  const [visible, setVisible] = useState(pageSize);
  const user = useUser();
  const photos = useReviewPhotos(reviews);
  // The user's own review stays on top, whatever the sort.
  const sorted = useMemo(() => [...reviews].sort((a, b) =>
    Number(isOwnReview(b, user)) - Number(isOwnReview(a, user)) || compare[sort](a, b)), [reviews, sort, user]);
  const [editing, setEditing] = useState('');
  const [returnTo, setReturnTo] = useState('');
  const [deleting, setDeleting] = useState<Review | null>(null);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');

  const close = (id: string) => { setEditing(''); setReturnTo(id); };
  const confirmDelete = () => {
    if (!deleting) return;
    const removed = removeReview(deleting);
    setStatus(removed ? 'Your review was deleted.' : '');
    setError(removed ? '' : 'Could not delete your review. Please try again.');
    setDeleting(null);
  };
  const feedback = (
    <>
      <p role="status" className="product-detail-form-success">{status}</p>
      {error && <p role="alert" className="product-detail-form-error">{error}</p>}
    </>
  );

  if (!reviews.length) return <>{feedback}<p className="product-detail-review-empty">{emptyText}</p></>;
  return (
    <div className="product-detail-review-list">
      {feedback}
      <div className="product-detail-review-toolbar">
        <span role="status">Showing {Math.min(visible, sorted.length)} of {sorted.length}</span>
        <label htmlFor={selectId}>Sort by{' '}
          <select id={selectId} value={sort} onChange={event => { setSort(event.target.value as Sort); setVisible(pageSize); }}>
            <option value="newest">Newest</option>
            <option value="highest">Highest rating</option>
            <option value="lowest">Lowest rating</option>
          </select>
        </label>
      </div>
      <div className="product-detail-review-grid">
        {sorted.slice(0, visible).map(review => editing === review.id ? (
          <ReviewForm key={review.id} targetType={review.targetType} targetId={review.targetId} existing={review} autoFocus
            verifyProductSlug={verifyProductSlug} verifySlugs={verifySlugs}
            onCancel={() => close(review.id)} onSaved={(_, photoError) => { if (!photoError) { close(review.id); setStatus('Your review was updated.'); } }} />
        ) : (
          <ReviewCard key={review.id} review={review} photos={photos[review.id]} isOwn={isOwnReview(review, user)} focusEdit={returnTo === review.id}
            onEdit={() => { setStatus(''); setReturnTo(''); setEditing(review.id); }}
            onDelete={() => { setStatus(''); setDeleting(review); }} />
        ))}
      </div>
      {sorted.length > visible && (
        <button type="button" className="product-detail-review-more" onClick={() => setVisible(count => count + pageSize)}>
          Show more reviews
        </button>
      )}
      <DeleteReviewModal show={!!deleting} onKeep={() => setDeleting(null)} onDelete={confirmDelete} />
    </div>
  );
}
