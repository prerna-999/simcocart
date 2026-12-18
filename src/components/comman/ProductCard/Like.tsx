import Link from 'next/link';
import type { Product } from '@/components/hooks/useProductFilters';

// Minimal "You may also like" row: same category first, then anything else.
// If you already have your own Like.tsx, keep yours and delete this file.
export default function YouMayAlsoLike({ currentProduct, allProducts }: { currentProduct: Product; allProducts: Product[] }) {
  const others = allProducts.filter(p => p.slug && p.slug !== currentProduct.slug);
  const picks = [
    ...others.filter(p => p.category === currentProduct.category),
    ...others.filter(p => p.category !== currentProduct.category),
  ].slice(0, 4);
  if (!picks.length) return null;
  return (
    <section className="product-detail-about-section" aria-labelledby="you-may-also-like">
      <h2 id="you-may-also-like">You may also like</h2>
      <div className="product-detail-review-grid">
        {picks.map(p => (
          <Link key={p.slug} href={'/product/' + p.slug} className="product-detail-review-card">
            {p.imageUrl && <img src={p.imageUrl} alt="" style={{ width: '100%', aspectRatio: '1', objectFit: 'contain' }} />}
            <strong>{p.title}</strong>
            <p>₹{p.price.toLocaleString('en-IN')}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}
