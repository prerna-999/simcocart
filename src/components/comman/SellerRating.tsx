import { Star } from 'lucide-react';

export default function SellerRating({ rating }: { rating: number }) {
  return (
    <span className="seller-rating" role="img" aria-label={'Seller rating ' + rating + ' out of 5'}>
      <Star size={16} fill="currentColor" aria-hidden /> <strong aria-hidden="true">{rating}</strong>
    </span>
  );
}
