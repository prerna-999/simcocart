import { useId, useMemo, useState } from 'react';
import ReviewCard from './ReviewCard';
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
  const sorted = useMemo(() => [...reviews].sort(compare[sort]), [reviews, sort]);

  if (!reviews.length) return <p className="product-detail-review-empty">{emptyText}</p>;
  return (
    <div className="product-detail-review-list">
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
        {sorted.slice(0, visible).map(review => <ReviewCard key={review.id} review={review} />)}
      </div>
      {sorted.length > visible && (
        <button type="button" className="product-detail-review-more" onClick={() => setVisible(count => count + pageSize)}>
          Show more reviews
        </button>
      )}
    </div>
  );
}
