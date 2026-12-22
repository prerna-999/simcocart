import { useRef, useState } from 'react';
import ReviewCard from '@/components/reviews/ReviewCard';
import ReviewForm from '@/components/reviews/ReviewForm';
import DeleteReviewModal from '@/components/reviews/DeleteReviewModal';
import { useUser } from '@/components/hooks/useHeaderState';
import { removeReview, useReviewPhotos, useReviews } from '@/components/hooks/useReviews';
import { readOrders, saveOrder, stepOf, type Order } from '@/lib/orders';
import { isOwnReview, sameAuthor, type Review } from '@/lib/reviews';

type Props = { order: Order; index: number; onChange: (order: Order) => void };

export default function OrderItemReviews({ order, index, onChange }: Props) {
  const item = order.items[index];
  const user = useUser();
  const { buyerReviews } = useReviews('product', item.slug);
  const sellerReviews = useReviews('seller', item.sellerId ?? '').buyerReviews;
  const [open, setOpen] = useState<'product' | 'seller'>();
  const [deleting, setDeleting] = useState(false);
  const [focusEdit, setFocusEdit] = useState(false);
  const [status, setStatus] = useState('');
  const sellerButton = useRef<HTMLButtonElement>(null);
  const writeButton = useRef<HTMLButtonElement>(null);
  const delivered = stepOf(order) === 3;

  // A review written with the old order form, used until the person has one in the review store.
  const old = item.review;
  const legacy: Review | undefined = old && Number.isInteger(old.rating) && old.rating >= 1 && old.rating <= 5
    ? { id: order.id + item.slug, targetType: 'product', targetId: item.slug, rating: old.rating, text: old.text, author: order.address.name || 'Customer', at: order.at, verified: true }
    : undefined;
  const review = buyerReviews.find(r => isOwnReview(r, user)) ?? legacy;
  const sellerReview = user ? sellerReviews.find(r => sameAuthor(r.author, user)) : undefined;
  const photos = useReviewPhotos(review ? [review] : []);

  const clearLegacy = () => {
    const fresh = readOrders().find(o => o.id === order.id) ?? order;
    if (!fresh.items[index]?.review) return;
    const next = { ...fresh, items: fresh.items.map((it, i) => i === index ? { ...it, review: undefined } : it) };
    try { saveOrder(next); onChange(next); } catch { setStatus('Could not update this order on this device.'); }
  };
  const close = () => { setFocusEdit(open === 'product'); if (open === 'seller') sellerButton.current?.focus(); else writeButton.current?.focus(); setOpen(undefined); };
  const start = (kind: 'product' | 'seller') => { setStatus(''); setFocusEdit(false); setOpen(kind); };
  const confirmDelete = () => {
    if (!review) return;
    if (removeReview(review)) { clearLegacy(); setStatus('Your review was deleted.'); }
    else setStatus('Could not delete your review. Please try again.');
    setDeleting(false);
  };

  if (!delivered && !review) return null;
  return (
    <div className="orders-review">
      {review && open !== 'product' && (
        <ReviewCard review={review} photos={photos[review.id]} isOwn focusEdit={focusEdit}
          onEdit={() => start('product')} onDelete={() => setDeleting(true)} />
      )}
      {delivered && (
        <div className="orders-actions">
          {!review && <button ref={writeButton} type="button" aria-expanded={open === 'product'} onClick={() => start('product')}>Write a review<span className="visually-hidden"> for {item.title}</span></button>}
          {item.sellerId && <button ref={sellerButton} type="button" aria-expanded={open === 'seller'} onClick={() => start('seller')}>Rate seller<span className="visually-hidden"> {item.sellerName}</span></button>}
        </div>
      )}
      {open === 'product' && (
        <ReviewForm targetType="product" targetId={item.slug} existing={review} verified orderId={order.id} autoFocus onCancel={close}
          onSaved={(_, photoError) => { clearLegacy(); if (!photoError) { setStatus('Your review was saved.'); close(); } }} />
      )}
      {open === 'seller' && item.sellerId && (
        <ReviewForm targetType="seller" targetId={item.sellerId} existing={sellerReview} verified verifySlugs={[item.slug]} orderId={order.id} autoFocus
          onCancel={close} onSaved={() => { setStatus('Your seller rating was saved.'); close(); }} />
      )}
      <p role="status" className="product-detail-form-success">{status}</p>
      <DeleteReviewModal show={deleting} onKeep={() => setDeleting(false)} onDelete={confirmDelete} />
    </div>
  );
}
