import { useEffect, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';
import { MapPin } from 'lucide-react';

import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import SellerRating from '@/components/comman/SellerRating';
import {
  useHomeCatalog,
  useSearchCatalog,
} from '@/components/hooks/useHomeCatalog';
import ReviewForm from '@/components/reviews/ReviewForm';
import ReviewList from '@/components/reviews/ReviewList';
import { useReviews } from '@/components/hooks/useReviews';
import { useUser } from '@/components/hooks/useHeaderState';
import { combineSellerRating, sameAuthor, SELLER_TAGS } from '@/lib/reviews';
import { getSeller } from '@/lib/sellers';

const first = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || '';

export default function SellerPage() {
  const { query, isReady } = useRouter();
  const { loading, error, settings } = useHomeCatalog();
  const catalog = useSearchCatalog();
  const id = first(query.id);
  const store = settings?.sellers?.find((item) => item.id === id);
  const seller = useMemo(
    () => getSeller(catalog, id, store),
    [catalog, id, store],
  );
  const products = useMemo(
    () => catalog.filter((product) => product.sellerId === id),
    [catalog, id],
  );
  const user = useUser();
  const { buyerReviews } = useReviews('seller', seller ? id : '');
  const ready = isReady && !loading && !error && !!seller;

  useEffect(() => {
    if (!ready || window.location.hash !== '#reviews') return;
    const frame = requestAnimationFrame(() =>
      document.getElementById('reviews')?.scrollIntoView(),
    );
    return () => cancelAnimationFrame(frame);
  }, [ready, id]);

  const pageTitle = (seller?.name ?? 'Seller not found') + ' | Simcocart';

  const crumbs = (
    <nav className="category-breadcrumb" aria-label="Breadcrumb">
      <Link href="/">Home</Link> / <Link href="/sellers">Sellers</Link> /{' '}
      <span>{seller?.name ?? 'Seller'}</span>
    </nav>
  );

  if (!isReady || loading) {
    return (
      <Container className="category-page">
        <p role="status">Loading seller…</p>
      </Container>
    );
  }

  if (error) {
    return (
      <Container className="category-page">
        <p role="alert">
          Could not load the full catalog. Please refresh to try again.
        </p>
      </Container>
    );
  }

  if (!seller) {
    return (
      <Container className="category-page">
        <Head>
          <title>{pageTitle}</title>
        </Head>
        <section className="cart-card text-center">
          <h1 className="product-listing-title">Seller not found</h1>
          <p>
            We couldn’t find a seller with this link. They may have been removed
            or the link may be wrong.
          </p>
          <Link href="/sellers" aria-label="Back to all sellers">
            Browse all sellers
          </Link>
        </section>
      </Container>
    );
  }

  const location = [seller.area, seller.city].filter(Boolean).join(', ');

  const rating = combineSellerRating(seller.rating, buyerReviews);
  const mine = user
    ? buyerReviews.find((review) => sameAuthor(review.author, user))
    : undefined;
  const slugs = products.map((product) => product.slug);
  const topTags = SELLER_TAGS.map((tag) => ({
    tag,
    count: buyerReviews.filter((review) => review.tags?.includes(tag)).length,
  }))
    .filter((entry) => entry.count > 0)
    .sort((a, b) => b.count - a.count);

  return (
    <Container className="category-page">
      <Head>
        <title>{pageTitle}</title>
      </Head>

      {crumbs}

      <header className="cart-card seller-header">
        <span className="seller-header-avatar" aria-hidden="true">
          {seller.name.charAt(0).toUpperCase()}
        </span>
        <div className="seller-header-body">
          <h1 className="product-listing-title">{seller.name}</h1>
          <div className="seller-header-meta">
            {rating !== undefined && <SellerRating rating={rating} />}
            <a className="seller-reviews-link" href="#reviews">
              Reviews
            </a>
            {location && (
              <span>
                <MapPin size={16} aria-hidden /> {location}
              </span>
            )}
            <span>
              {seller.count} {seller.count === 1 ? 'product' : 'products'}
            </span>
          </div>
          {seller.categories.length > 0 && (
            <ul
              className="seller-chips"
              aria-label={'Categories sold by ' + seller.name}
            >
              {seller.categories.map((category) => (
                <li key={category} className="seller-chip">
                  {category}
                </li>
              ))}
            </ul>
          )}
        </div>
      </header>

      <ProductListingLayout
        key={id}
        home
        titleAs="h2"
        clearNow
        title={'Products from ' + seller.name}
        products={products}
      />

      <section
        id="reviews"
        className="seller-reviews-section"
        aria-labelledby="seller-reviews-heading"
      >
        <h2 id="seller-reviews-heading">Seller reviews</h2>
        <div className="seller-reviews-summary">
          {rating !== undefined && (
            <span>
              <strong>{rating}</strong> out of 5
            </span>
          )}
          <span>
            {buyerReviews.length}{' '}
            {buyerReviews.length === 1 ? 'review' : 'reviews'}
          </span>
        </div>
        {topTags.length > 0 && (
          <ul className="seller-reviews-tags" aria-label="Most used tags">
            {topTags.map(({ tag, count }) => (
              <li key={tag}>
                {tag} ({count})
              </li>
            ))}
          </ul>
        )}
        <div className="seller-reviews-body">
          <ReviewForm
            key={id}
            targetType="seller"
            targetId={id}
            existing={mine}
            verifySlugs={slugs}
          />
          <ReviewList
            key={'list-' + id}
            reviews={buyerReviews}
            verifySlugs={slugs}
            emptyText="No reviews for this seller yet. Be the first to rate them."
          />
        </div>
      </section>
    </Container>
  );
}