import type { Review, ReviewTarget } from '@/lib/reviews';

// Test data only: set to false (or delete this file) before going live.
export const SHOW_DUMMY_REVIEWS = true;

const rows: [ReviewTarget, string, number, string, string, string][] = [
  [
    'product',
    'sti-mens-shirts',
    4,
    'Rahul Sharma',
    'Good fit',
    'Fabric feels comfortable and the stitching is neat. Colour is close to the photo.',
  ],
  [
    'product',
    'boltx-wireless-bluetooth-earbuds',
    5,
    'Priya Verma',
    'Great sound for the price',
    'Pairing was quick and the battery easily lasts my daily commute.',
  ],
  [
    'product',
    'chitrarekha-attractive-kurti-set',
    4,
    'Simran Kaur',
    'Lovely print',
    'Wore it for a family function. Length is slightly long for me.',
  ],
  [
    'product',
    'samsung-galaxy-s23',
    5,
    'Amit Gupta',
    'Smooth and compact',
    'Camera is excellent in daylight and the phone is easy to hold.',
  ],
  [
    'product',
    'zentek-smartwatch-pro',
    3,
    'Neha Singh',
    'Decent watch',
    'Display is bright but notifications arrive a little late sometimes.',
  ],
  [
    'product',
    'relaxed-fashionable-men-slippers',
    2,
    'Vikram Rao',
    'Size runs small',
    'Comfortable material, but I had to exchange for a bigger size.',
  ],
  [
    'seller',
    'gopro',
    5,
    'Anjali Mehta',
    'Quick delivery',
    'Order arrived the same day and was packed well.',
  ],
  [
    'seller',
    'city-mobile',
    4,
    'Harpreet Gill',
    'Genuine product',
    'Sealed box with bill. The seller answered my questions politely.',
  ],
];

export const dummyReviews: Review[] = rows.map(
  ([targetType, targetId, rating, author, title, text], i) => ({
    id: 'demo-page-' + i,
    targetType,
    targetId,
    rating,
    author,
    title,
    text,
    at: Date.UTC(2026, 11, 18 - i * 3),
    verified: i % 3 !== 2,
  }),
);
