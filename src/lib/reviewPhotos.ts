// Demo storage. Upload to object storage (S3/Cloudinary) via the backend later.
const KEY = 'simcocart_review_photos';
const FULL = 'Could not save photos on this device. Remove a photo or try smaller images.';
export const MAX_REVIEW_PHOTOS = 4;

export function readAllReviewPhotos(): Record<string, string[]> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    return {};
  }
}
export const readReviewPhotos = (reviewId: string): string[] =>
  readAllReviewPhotos()[reviewId] ?? [];

export function saveReviewPhotos(reviewId: string, photos: string[]) {
  const all = readAllReviewPhotos();
  if (photos.length) all[reviewId] = photos.slice(0, MAX_REVIEW_PHOTOS);
  else delete all[reviewId];
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    throw new Error(FULL);
  }
}

export function deleteReviewPhotos(reviewId: string) {
  try {
    saveReviewPhotos(reviewId, []);
  } catch {
    /* storage blocked: nothing else to do */
  }
}
