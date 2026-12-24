import { useCallback, useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { Container } from 'react-bootstrap';

import { useUser } from '@/components/hooks/useHeaderState';
import { useLoginHref } from '@/components/hooks/useLoginHref';
import { removeReview, useReviewPhotos } from '@/components/hooks/useReviews';
import DeleteReviewModal from '@/components/reviews/DeleteReviewModal';
import ReviewCard from '@/components/reviews/ReviewCard';
import ReviewForm from '@/components/reviews/ReviewForm';
import StarRating from '@/components/reviews/StarRating';
import { allProducts, getProductBySlug } from '@/data/allProducts';
import { categoryProducts } from '@/data/categoryCatalog';
import { dummyReviews, SHOW_DUMMY_REVIEWS } from '@/data/dummyReviews';
import { productHref } from '@/lib/Header';
import { readOrders, stepOf, type Order } from '@/lib/orders';
import {
  getOrderReviews,
  isOwnReview,
  readReviews,
  sameAuthor,
  type Review,
  type ReviewTarget,
} from '@/lib/reviews';
import { sellerHref } from '@/lib/sellers';

type View = 'all' | 'mine' | 'pending';
type Target = { type: ReviewTarget; id: string; name: string };

const views: [View, string][] = [
  ['all', 'All reviews'],
  ['mine', 'My reviews'],
  ['pending', 'To review'],
];
const keyOf = (type: ReviewTarget, id: string) => type + ':' + id;

function readData() {
  const orders = readOrders();
  const stored = readReviews();
  const slugs = [...new Set(orders.flatMap((o) => o.items.map((i) => i.slug)))];
  const old = slugs
    .flatMap(getOrderReviews)
    .filter(
      (r) =>
        !stored.some(
          (s) =>
            s.targetType === 'product' &&
            s.targetId === r.targetId &&
            sameAuthor(s.author, r.author),
        ),
    );
  return { orders, reviews: [...stored, ...old] };
}

function nameOf(type: ReviewTarget, id: string, orders: Order[]) {
  const items = orders.flatMap((o) => o.items);
  if (type === 'product')
    return (
      getProductBySlug(id)?.title ??
      items.find((i) => i.slug === id)?.title ??
      id
    );
  return (
    [...allProducts, ...categoryProducts].find((p) => p.sellerId === id)
      ?.sellerName ??
    items.find((i) => i.sellerId === id)?.sellerName ??
    id
  );
}

export default function ReviewsPage() {
  const user = useUser();
  const loginLink = useLoginHref();
  const [data, setData] = useState<ReturnType<typeof readData>>();
  const [view, setView] = useState<View>('all');
  const [type, setType] = useState('all');
  const [stars, setStars] = useState('all');
  const [sort, setSort] = useState('newest');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(''); // id of the review or item being written
  const [deleting, setDeleting] = useState<Review | null>(null);
  const [status, setStatus] = useState('');

  const sync = useCallback(() => setData(readData()), []);
  useEffect(() => {
    sync();
    const events = ['reviews-updated', 'storage'];
    events.forEach((e) => window.addEventListener(e, sync));
    return () => events.forEach((e) => window.removeEventListener(e, sync));
  }, [sync]);

  const saved = data?.reviews ?? [];
  const reviews =
    SHOW_DUMMY_REVIEWS && view === 'all' ? [...saved, ...dummyReviews] : saved;
  const orders = data?.orders ?? [];
  const photos = useReviewPhotos(reviews);
  const matches = (kind: ReviewTarget, name: string) =>
    (type === 'all' || type === kind) &&
    name.toLowerCase().includes(query.trim().toLowerCase());

  const scoped = reviews.filter(
    (r) =>
      (view !== 'mine' || isOwnReview(r, user)) &&
      matches(r.targetType, nameOf(r.targetType, r.targetId, orders)),
  );
  const shown = scoped
    .filter((r) => stars === 'all' || r.rating === Number(stars))
    .sort((a, b) =>
      sort === 'highest'
        ? b.rating - a.rating || b.at - a.at
        : sort === 'lowest'
          ? a.rating - b.rating || b.at - a.at
          : b.at - a.at,
    );
  const average = scoped.length
    ? Math.round(
        (scoped.reduce((sum, r) => sum + r.rating, 0) / scoped.length) * 10,
      ) / 10
    : 0;

  // Delivered items the signed-in customer has not reviewed yet (product and seller).
  const targets = new Map<string, Target>();
  if (user) {
    orders
      .filter((o) => stepOf(o) === 3)
      .flatMap((o) => o.items)
      .forEach((item) => {
        targets.set(keyOf('product', item.slug), {
          type: 'product',
          id: item.slug,
          name: item.title,
        });
        if (item.sellerId)
          targets.set(keyOf('seller', item.sellerId), {
            type: 'seller',
            id: item.sellerId,
            name: item.sellerName ?? item.sellerId,
          });
      });
    saved
      .filter((r) => sameAuthor(r.author, user))
      .forEach((r) => targets.delete(keyOf(r.targetType, r.targetId)));
  }
  const pending = [...targets.values()].filter((t) => matches(t.type, t.name));

  const hrefOf = (kind: ReviewTarget, id: string) =>
    kind === 'product'
      ? productHref(id, !getProductBySlug(id))
      : sellerHref(id);
  const slugsOf = (id: string) => [
    ...new Set([
      ...[...allProducts, ...categoryProducts]
        .filter((p) => p.sellerId === id)
        .map((p) => p.slug),
      ...orders
        .flatMap((o) => o.items)
        .filter((i) => i.sellerId === id)
        .map((i) => i.slug),
    ]),
  ];
  const thumb = (kind: ReviewTarget, id: string) => {
    const src =
      kind === 'product'
        ? (getProductBySlug(id)?.imageUrl ??
          orders.flatMap((o) => o.items).find((i) => i.slug === id)?.imageUrl)
        : undefined;
    return src ? <img src={src} alt="" loading="lazy" /> : null;
  };
  const form = (kind: ReviewTarget, id: string, existing?: Review) => (
    <ReviewForm
      autoFocus
      targetType={kind}
      targetId={id}
      existing={existing}
      verifyProductSlug={kind === 'product' ? id : undefined}
      verifySlugs={kind === 'seller' ? slugsOf(id) : undefined}
      onSaved={(_, photoError) => {
        setOpen('');
        setStatus(
          photoError
            ? 'Review saved, photos not: ' + photoError
            : 'Your review is saved.',
        );
        sync();
      }}
      onCancel={() => setOpen('')}
    />
  );
  const select = (
    label: string,
    value: string,
    set: (v: string) => void,
    options: [string, string][],
  ) => (
    <label>
      {label}
      <select
        className="form-select"
        value={value}
        onChange={(e) => set(e.target.value)}
      >
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <Container className="rv-page py-4 py-md-5 text-break">
      <Head>
        <title>Customer reviews | Simcocart</title>
      </Head>
      <header className="rv-head">
        <h1 className="product-listing-title">Customer reviews</h1>
        <p>Read what buyers say, and share your own experience.</p>
      </header>

      {view !== 'pending' && scoped.length > 0 && (
        <section className="rv-summary" aria-label="Rating summary">
          <div className="rv-score">
            <strong>{average}</strong>
            <StarRating value={average} />
            <div>
              {scoped.length} {scoped.length === 1 ? 'review' : 'reviews'}
            </div>
          </div>
          <div>
            {[5, 4, 3, 2, 1].map((n) => {
              const count = scoped.filter((r) => r.rating === n).length;
              return (
                <button
                  key={n}
                  type="button"
                  className="rv-bar"
                  aria-pressed={stars === String(n)}
                  aria-label={'Show ' + n + ' star reviews, ' + count}
                  onClick={() =>
                    setStars(stars === String(n) ? 'all' : String(n))
                  }
                >
                  <span>{n} ★</span>
                  <span>
                    <i style={{ width: (count / scoped.length) * 100 + '%' }} />
                  </span>
                  <span>{count}</span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      <div className="rv-tabs" role="group" aria-label="Show">
        {views.map(([value, text]) => (
          <button
            key={value}
            type="button"
            aria-pressed={view === value}
            onClick={() => {
              setView(value);
              setOpen('');
              setStatus('');
            }}
          >
            {text}
          </button>
        ))}
      </div>
      <div className="rv-filters">
        <label>
          Search
          <input
            type="search"
            className="form-control"
            placeholder="Product or seller"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        {select('Type', type, setType, [
          ['all', 'Products and sellers'],
          ['product', 'Products'],
          ['seller', 'Sellers'],
        ])}
        {view !== 'pending' &&
          select('Rating', stars, setStars, [
            ['all', 'All ratings'],
            ...[5, 4, 3, 2, 1].map((n): [string, string] => [
              String(n),
              n + ' stars',
            ]),
          ])}
        {view !== 'pending' &&
          select('Sort by', sort, setSort, [
            ['newest', 'Newest'],
            ['highest', 'Highest rating'],
            ['lowest', 'Lowest rating'],
          ])}
      </div>
      <div className="d-flex justify-content-between align-items-center my-2">
        <span role="status">{status}</span>
        <button
          type="button"
          className="btn btn-outline-primary btn-sm px-3 py-2 flex-shrink-0"
          onClick={() => {
            setQuery('');
            setType('all');
            setStars('all');
            setSort('newest');
          }}
        >
          Clear filters
        </button>
      </div>

      {!data ? (
        <p>Loading reviews…</p>
      ) : view !== 'all' && !user ? (
        <div className="rv-empty">
          Please <Link href={loginLink}>log in</Link> to see and write your
          reviews.
        </div>
      ) : view === 'pending' ? (
        <>
          {!pending.length && (
            <div className="rv-empty">
              No items to review. Delivered purchases appear here.{' '}
              <Link href="/orders">View orders</Link>
            </div>
          )}
          <div className="rv-grid">
            {pending.map((t) => {
              const key = keyOf(t.type, t.id);
              return (
                <div key={key} className="rv-item">
                  <div className="rv-product">
                    {thumb(t.type, t.id)}
                    <Link href={hrefOf(t.type, t.id)}>
                      {t.type === 'seller' ? 'Seller: ' : ''}
                      {t.name}
                    </Link>
                    {open !== key && (
                      <button
                        type="button"
                        className="btn btn-sm btn-outline-primary"
                        onClick={() => setOpen(key)}
                      >
                        Write a review
                      </button>
                    )}
                  </div>
                  {open === key && form(t.type, t.id)}
                </div>
              );
            })}
          </div>
        </>
      ) : (
        <>
          {!shown.length && (
            <div className="rv-empty">
              No reviews match these filters. Clear the filters to see more.
            </div>
          )}
          <div className="rv-grid">
            {shown.map((r) => (
              <div key={r.id} className="rv-item">
                <div className="rv-product">
                  {thumb(r.targetType, r.targetId)}
                  <Link href={hrefOf(r.targetType, r.targetId)}>
                    {r.targetType === 'seller' ? 'Seller: ' : ''}
                    {nameOf(r.targetType, r.targetId, orders)}
                  </Link>
                </div>
                {open === r.id ? (
                  form(r.targetType, r.targetId, r)
                ) : (
                  <ReviewCard
                    review={r}
                    photos={photos[r.id]}
                    isOwn={isOwnReview(r, user)}
                    onEdit={() => setOpen(r.id)}
                    onDelete={() => setDeleting(r)}
                  />
                )}
              </div>
            ))}
          </div>
        </>
      )}
      <DeleteReviewModal
        show={!!deleting}
        onKeep={() => setDeleting(null)}
        onDelete={() => {
          if (deleting)
            setStatus(
              removeReview(deleting)
                ? 'Your review was deleted.'
                : 'Could not delete your review.',
            );
          setDeleting(null);
          sync();
        }}
      />
    </Container>
  );
}