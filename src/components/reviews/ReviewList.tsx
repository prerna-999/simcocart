import { useId, useMemo, useState } from 'react';
import { Button, Modal } from 'react-bootstrap';
import ReviewCard from './ReviewCard';
import ReviewForm from './ReviewForm';
import { useUser } from '@/components/hooks/useHeaderState';
import { removeReview } from '@/components/hooks/useReviews';
import { isOwnReview } from '@/lib/reviews';
import type { Review } from '@/lib/reviews';

type Sort = 'newest' | 'highest' | 'lowest';
const compare: Record<Sort, (a: Review, b: Review) => number> = {
  newest: (a, b) => b.at - a.at,
  highest: (a, b) => b.rating - a.rating || b.at - a.at,
  lowest: (a, b) => a.rating - b.rating || b.at - a.at,
};

type Props = { reviews: Review[]; pageSize?: number; emptyText?: string };

export default function ReviewList({ reviews, pageSize = 5, emptyText = 'No reviews yet. Be the first to review this product.' }: Props) {
  const selectId = useId();
  const [sort, setSort] = useState<Sort>('newest');
  const [visible, setVisible] = useState(pageSize);
  const user = useUser();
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
            onCancel={() => close(review.id)} onSaved={() => { close(review.id); setStatus('Your review was updated.'); }} />
        ) : (
          <ReviewCard key={review.id} review={review} isOwn={isOwnReview(review, user)} focusEdit={returnTo === review.id}
            onEdit={() => { setStatus(''); setReturnTo(''); setEditing(review.id); }}
            onDelete={() => { setStatus(''); setDeleting(review); }} />
        ))}
      </div>
      {sorted.length > visible && (
        <button type="button" className="product-detail-review-more" onClick={() => setVisible(count => count + pageSize)}>
          Show more reviews
        </button>
      )}
      <Modal show={!!deleting} onHide={() => setDeleting(null)} centered aria-labelledby={selectId + '-delete'}>
        <Modal.Header closeButton><Modal.Title id={selectId + '-delete'}>Delete your review?</Modal.Title></Modal.Header>
        <Modal.Body>This will remove your rating from the summary. You can write a new review later.</Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setDeleting(null)}>Keep review</Button>
          <Button variant="danger" onClick={confirmDelete}>Delete review</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
