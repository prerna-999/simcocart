import { readOrders, saveOrder, stepOf } from '@/lib/orders';
import { deleteReviewPhotos } from '@/lib/reviewPhotos';

// Demo store (browser only). Replace with API calls when the backend is ready.
const KEY = 'simcocart_reviews';

export type ReviewTarget = 'product' | 'seller';
// targetId = product slug for products, sellerId for sellers.
export type Review = {
  id: string;
  targetType: ReviewTarget;
  targetId: string;
  rating: number;
  title?: string;
  text: string;
  author: string;
  at: number;
  verified: boolean;
  updatedAt?: number;
  photoCount?: number; // product reviews only
  tags?: string[]; // seller reviews only
  orderId?: string;
};

export const SELLER_TAGS = [
  'Fast delivery',
  'Good packaging',
  'Genuine product',
  'Helpful support',
  'Accurate description',
];
export const MAX_SELLER_TAGS = 4;
const cleanTags = (tags: string[] = []) =>
  SELLER_TAGS.filter((tag) => tags.includes(tag)).slice(0, MAX_SELLER_TAGS);

export const REVIEW_RULES = { titleMax: 80, textMin: 10, textMax: 1000 };

export type ReviewErrors = { rating?: string; title?: string; text?: string };

export const sameAuthor = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();
export const newReviewId = () =>
  'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

export function validateReviewInput({
  rating,
  title = '',
  text,
}: {
  rating: number;
  title?: string;
  text: string;
}): ReviewErrors {
  const errors: ReviewErrors = {};
  const length = text.trim().length;
  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    errors.rating = 'Select a star rating from 1 to 5.';
  if (title.trim().length > REVIEW_RULES.titleMax)
    errors.title = 'Title can be up to ' + REVIEW_RULES.titleMax + ' characters.';
  if (length < REVIEW_RULES.textMin)
    errors.text = 'Write at least ' + REVIEW_RULES.textMin + ' characters.';
  else if (length > REVIEW_RULES.textMax)
    errors.text =
      'Keep your review under ' + REVIEW_RULES.textMax.toLocaleString('en-IN') + ' characters.';
  return errors;
}

function isReview(value: unknown): value is Review {
  if (typeof value !== 'object' || value === null) return false;
  const r = value as Record<string, unknown>;
  return (
    typeof r.id === 'string' &&
    (r.targetType === 'product' || r.targetType === 'seller') &&
    typeof r.targetId === 'string' &&
    typeof r.rating === 'number' &&
    typeof r.text === 'string' &&
    typeof r.author === 'string' &&
    typeof r.at === 'number' &&
    typeof r.verified === 'boolean' &&
    (r.title === undefined || typeof r.title === 'string') &&
    (r.updatedAt === undefined || typeof r.updatedAt === 'number') &&
    (r.photoCount === undefined || typeof r.photoCount === 'number') &&
    (r.tags === undefined ||
      (Array.isArray(r.tags) && r.tags.every((tag) => typeof tag === 'string'))) &&
    (r.orderId === undefined || typeof r.orderId === 'string')
  );
}

export function readReviews(): Review[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter(isReview) : [];
  } catch {
    return [];
  }
}

/** Newest first. */
export function getReviews(targetType: ReviewTarget, targetId: string): Review[] {
  return readReviews()
    .filter((r) => r.targetType === targetType && r.targetId === targetId)
    .sort((a, b) => b.at - a.at);
}

export function getUserReview(
  targetType: ReviewTarget,
  targetId: string,
  author: string,
): Review | undefined {
  return readReviews().find(
    (r) => r.targetType === targetType && r.targetId === targetId && sameAuthor(r.author, author),
  );
}

/**
 * Adds a review or updates it (by id). One review per user per target: if this author already
 * reviewed the target, that review is replaced and keeps its id. Returns null if the review
 * breaks the rules or the browser storage is unavailable.
 */
export function saveReview(review: Review): Review | null {
  const text = review.text.trim();
  const title = review.title?.trim() || undefined;
  const author = review.author.trim();
  if (
    !author ||
    !review.targetId ||
    Object.keys(validateReviewInput({ rating: review.rating, title, text })).length
  )
    return null;
  try {
    const all = readReviews();
    const same = (r: Review) =>
      r.id === review.id ||
      (r.targetType === review.targetType &&
        r.targetId === review.targetId &&
        sameAuthor(r.author, author));
    const previous = all.find(same);
    // An edit keeps the original date and records when it changed.
    const tags = review.targetType === 'seller' ? cleanTags(review.tags) : [];
    const saved: Review = {
      ...review,
      id: previous?.id ?? review.id,
      title,
      text,
      author,
      tags: tags.length ? tags : undefined,
      at: previous?.at ?? review.at,
      updatedAt: previous ? Date.now() : review.updatedAt,
    };
    localStorage.setItem(KEY, JSON.stringify([saved, ...all.filter((r) => !same(r))]));
    return saved;
  } catch {
    return null;
  }
}

/** Updates the photo count without marking the review as edited again. */
export function setReviewPhotoCount(id: string, count: number) {
  try {
    localStorage.setItem(
      KEY,
      JSON.stringify(
        readReviews().map((r) => (r.id === id ? { ...r, photoCount: count || undefined } : r)),
      ),
    );
  } catch {
    /* the photos are saved; the count is only informational */
  }
}

// Demo matching by name. Use the user id when the backend exists.
export const isOwnReview = (review: Review, user: string | null | undefined) =>
  !!user && sameAuthor(review.author, user) && !review.id.startsWith('demo-');

/** Removes a review, including its copy inside an old order so it does not come back. */
export function deleteReview(review: Review): boolean {
  try {
    const left = readReviews().filter((r) => r.id !== review.id);
    localStorage.setItem(KEY, JSON.stringify(left));
    deleteReviewPhotos(review.id);
    if (review.targetType === 'product')
      readOrders().forEach((order) => {
        let changed = false;
        const items = order.items.map((item) => {
          const match =
            item.review &&
            item.slug === review.targetId &&
            (order.id + item.slug === review.id ||
              sameAuthor(order.address?.name || 'Customer', review.author));
          if (!match) return item;
          changed = true;
          return { ...item, review: undefined };
        });
        if (changed) saveOrder({ ...order, items });
      });
    return true;
  } catch {
    return false;
  }
}

/** Reviews buyers already wrote from /orders (order.items[].review), mapped to the Review shape. */
export function getOrderReviews(slug: string): Review[] {
  return readOrders().flatMap((order) =>
    order.items.flatMap((item) => {
      const given = item.slug === slug ? item.review : undefined;
      if (!given || !Number.isInteger(given.rating) || given.rating < 1 || given.rating > 5)
        return [];
      return [
        {
          id: order.id + slug,
          targetType: 'product' as const,
          targetId: slug,
          rating: given.rating,
          text: given.text,
          author: order.address?.name || 'Customer',
          at: order.at,
          verified: true,
        },
      ];
    }),
  );
}

/** True when the user has a delivered order (step 3) that contains this product. */
export const hasDeliveredOrder = (slug: string) =>
  readOrders().some(
    (order) => stepOf(order) === 3 && order.items.some((item) => item.slug === slug),
  );

/** True when the user has a delivered order with any of this seller's products. */
export const hasDeliveredOrderFromSeller = (slugs: string[]) =>
  readOrders().some(
    (order) => stepOf(order) === 3 && order.items.some((item) => slugs.includes(item.slug)),
  );

export type RatingSummary = { average: number; count?: number; breakdown: number[] };

/**
 * Product summary. Without buyer reviews the product's own numbers are returned untouched.
 * With buyer reviews they are added on top of the product's base data: the base rating counts as
 * `count` ratings, and the base breakdown percentages (5 star to 1 star) become star counts.
 * The two demo comments are samples of that base, so they are not counted again.
 */
export function summarizeReviews(
  base: { rating: number; count?: number; breakdown: number[] },
  buyer: Review[],
): RatingSummary {
  if (!buyer.length) return { average: base.rating, count: base.count, breakdown: base.breakdown };
  const baseCount = Number.isFinite(base.rating) ? (base.count ?? 0) : 0;
  const stars = [0, 0, 0, 0, 0]; // index 0 = 5 stars
  if (base.breakdown.length === 5)
    base.breakdown.forEach((percent, i) => {
      stars[i] = (percent / 100) * baseCount;
    });
  buyer.forEach((r) => {
    stars[5 - r.rating] += 1;
  });
  const total = baseCount + buyer.length;
  const sum = (baseCount ? base.rating * baseCount : 0) + buyer.reduce((s, r) => s + r.rating, 0);
  return {
    average: Math.round((sum / total) * 10) / 10,
    count: total,
    breakdown: stars.map((n) => Math.round((n / total) * 100)),
  };
}

/**
 * Seller rating = the seller's base rating counted as SELLER_BASE_WEIGHT ratings, plus the buyer
 * seller-reviews. Without buyer reviews the base rating is returned unchanged.
 */
const SELLER_BASE_WEIGHT = 10;
export function combineSellerRating(base: number | undefined, buyer: Review[]): number | undefined {
  if (!buyer.length) return base;
  const weight = base === undefined ? 0 : SELLER_BASE_WEIGHT;
  const sum = (base ?? 0) * weight + buyer.reduce((s, r) => s + r.rating, 0);
  return Math.round((sum / (weight + buyer.length)) * 10) / 10;
}
