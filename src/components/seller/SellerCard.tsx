import Link from 'next/link';
import { MapPin } from 'lucide-react';
import SellerRating from '@/components/comman/SellerRating';
import { getSearchUrl } from '@/lib/Header';
import { sellerHref } from '@/lib/sellers';

export type SellerCardData = {
  id?: string;
  name: string;
  rating?: number;
  categories: string[];
  city?: string;
  area?: string;
  productCount?: number;
};

type Props = {
  seller: SellerCardData;
  // 'detailed' adds location, product count and category chips (/sellers page and search results). 'basic' shows a plain category line.
  variant?: 'basic' | 'detailed';
};

const MAX_CHIPS = 3;

export default function SellerCard({ seller, variant = 'basic' }: Props) {
  const { id, name, rating, categories, city, area, productCount } = seller;
  const location = [area, city].filter(Boolean).join(', ');
  const shownCategories = categories.slice(0, MAX_CHIPS);
  const hiddenCategories = categories.slice(MAX_CHIPS);
  return (
    <section className="product-card p-4 h-100">
      <h2 className="h5 text-break">{name}</h2>
      <p className="mb-2">
        {rating !== undefined ? <SellerRating rating={rating} /> : <span className="text-muted">No ratings yet</span>}
      </p>
      {variant === 'detailed' ? (
        <div className="flex-grow-1">
          {location && (
            <p className="seller-card-meta sellers-card-location mb-1">
              <MapPin size={16} className="sellers-card-icon" aria-hidden />
              <span className="text-break">{location}</span>
            </p>
          )}
          {productCount !== undefined && <p className="seller-card-meta mb-2">{productCount} {productCount === 1 ? 'product' : 'products'}</p>}
          {categories.length > 0 && (
            <ul className="seller-chips" aria-label={'Categories sold by ' + name}>
              {shownCategories.map(category => <li key={category} className="seller-chip text-break">{category}</li>)}
              {hiddenCategories.length > 0 && (
                <li className="seller-chip sellers-chip-more">
                  +{hiddenCategories.length} more
                  <span className="visually-hidden"> categories: {hiddenCategories.join(', ')}</span>
                </li>
              )}
            </ul>
          )}
        </div>
      ) : (
        <p className="flex-grow-1 text-capitalize">{categories.join(', ')}</p>
      )}
      <Link href={id ? sellerHref(id) : getSearchUrl(name)} className="sellers-card-link" aria-label={'Shop products from ' + name}>
        Shop products
      </Link>
    </section>
  );
}
