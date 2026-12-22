import { useEffect, useMemo, useState } from 'react';
import { deleteReview, getOrderReviews, getReviews, saveReview, sameAuthor, setReviewPhotoCount } from '@/lib/reviews';
import { readAllReviewPhotos, saveReviewPhotos } from '@/lib/reviewPhotos';
import type { Review, ReviewTarget } from '@/lib/reviews';

const EVENT = 'reviews-updated';

export type DemoReview = { name: string; rating: number; comment: string };

/** Saves a review and tells every useReviews() on the page to refresh. */
export function submitReview(review: Review): Review | null {
  const saved = saveReview(review);
  if (saved) window.dispatchEvent(new Event(EVENT));
  return saved;
}

export function removeReview(review: Review): boolean {
  const removed = deleteReview(review);
  window.dispatchEvent(new Event(EVENT));
  return removed;
}

/** Saves the photos of a saved review. Throws a friendly error when storage is full. */
export function submitReviewPhotos(id: string, photos: string[]) {
  saveReviewPhotos(id, photos);
  setReviewPhotoCount(id, photos.length);
  window.dispatchEvent(new Event(EVENT));
}

/** Photos for a whole list: storage is read once, after render. */
export function useReviewPhotos(reviews: Review[]): Record<string, string[]> {
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const key = reviews.map(r => r.id).join(',');
  useEffect(() => {
    const sync = () => setPhotos(readAllReviewPhotos());
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [key]);
  return photos;
}

/** Same id, or same author (the newer store review wins over a review written from /orders). */
function mergeBuyerReviews(stored: Review[], fromOrders: Review[]): Review[] {
  const merged: Review[] = [];
  for (const review of [...stored, ...fromOrders]) {
    if (merged.some(r => r.id === review.id || sameAuthor(r.author, review.author))) continue;
    merged.push(review);
  }
  return merged.sort((a, b) => b.at - a.at);
}

/**
 * Reviews for one product or seller.
 * - buyerReviews: lib/reviews + (products only) reviews written from /orders, newest first.
 * - reviews: demo reviews from the product data + buyerReviews.
 * Reads storage only inside useEffect, so the first render matches the server.
 */
export function useReviews(targetType: ReviewTarget, targetId: string, demo: DemoReview[] = []) {
  const [buyerReviews, setBuyerReviews] = useState<Review[]>([]);

  useEffect(() => {
    if (!targetId) { setBuyerReviews([]); return; }
    const sync = () => setBuyerReviews(mergeBuyerReviews(
      getReviews(targetType, targetId),
      targetType === 'product' ? getOrderReviews(targetId) : [],
    ));
    sync();
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [targetType, targetId]);

  const reviews = useMemo<Review[]>(() => [
    ...buyerReviews,
    ...demo.map((item, index): Review => ({
      id: 'demo-' + targetId + '-' + index, targetType, targetId, rating: Math.max(1, Math.min(5, Math.round(item.rating))),
      text: item.comment, author: item.name, at: 0, verified: false,
    })),
  ], [buyerReviews, demo, targetType, targetId]);

  return { reviews, buyerReviews };
}
