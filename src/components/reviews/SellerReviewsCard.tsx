import Link from 'next/link';
import { MapPin } from 'lucide-react';
import ReviewCard from './ReviewCard';
import ReviewForm from './ReviewForm';
import StarRating from './StarRating';
import { useUser } from '@/components/hooks/useHeaderState';
import { sellerHref } from '@/lib/sellers';
import { sameAuthor } from '@/lib/reviews';
import type { Review } from '@/lib/reviews';

type Props = {
  sellerId?: string;
  sellerName: string;
  rating?: number; // combined rating, see combineSellerRating()
  reviews: Review[]; // buyer seller-reviews, newest first
  city?: string;
  area?: string;
  verifySlugs?: string[]; // all products of this seller
};

export default function SellerReviewsCard({ sellerId, sellerName, rating, reviews, city, area, verifySlugs }: Props) {
  const user = useUser();
  const mine = user ? reviews.find(review => sameAuthor(review.author, user)) : undefined;
  const location = [area, city].filter(Boolean).join(', ');
  return (
    <section className="product-detail-review-section product-detail-seller-section" aria-labelledby="seller-information-heading">
      <h2 id="seller-information-heading">Seller information</h2>
      <div className="product-detail-seller-summary">
        <strong>{sellerId ? <Link href={sellerHref(sellerId)}>{sellerName}</Link> : sellerName}</strong>
        {rating !== undefined && <><StarRating value={rating} /><span>{rating} out of 5</span></>}
        {sellerId && <span>{reviews.length} seller {reviews.length === 1 ? 'review' : 'reviews'}</span>}
        {location && <span className="product-detail-seller-location"><MapPin size={16} aria-hidden /> {location}</span>}
      </div>
      {sellerId && (
        <>
          {reviews.length > 0
            ? <div className="product-detail-review-grid">{reviews.slice(0, 3).map(review => <ReviewCard key={review.id} review={review} />)}</div>
            : <p className="product-detail-review-empty">No seller reviews yet.</p>}
          <Link className="product-detail-seller-all-link" href={sellerHref(sellerId) + '#reviews'}>View all seller reviews</Link>
          <ReviewForm targetType="seller" targetId={sellerId} existing={mine} verifySlugs={verifySlugs} />
        </>
      )}
    </section>
  );
}
