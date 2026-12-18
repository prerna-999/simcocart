import { getProductBySlug } from '@/data/allProducts';
import { Heart } from 'lucide-react';
import { useWishlist, toggleWishlist } from '@/components/hooks/useWishlist';
import { productHref } from '@/lib/Header';
import Link from 'next/link';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import type { Product } from '@/components/hooks/useProductFilters';
import CartControl from './CartControl';

interface ProductCardProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
  rank?: number; // optional ranking badge (Best Sellers)
}

export default function ProductCard({ product, onAddToCart, rank }: ProductCardProps) {
  const catalog = useHomeCatalog();
  const remote = !getProductBySlug(product.slug) || (!!process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim() && catalog.products.some(item => item.slug === product.slug));
  const { slug, title, category, price, rating, reviewCount, imageUrl, sellerName, mrp } = product;
  const wished = useWishlist().some(item => item.slug === slug);
  const stars = Math.max(0, Math.min(5, Math.round(rating)));

  return (
    <article className="product-card">
      {rank != null && (
        <span className="product-card-rank"><span className="visually-hidden">Best seller rank </span>#{rank}</span>
      )}
      <button type="button" className="product-card-wishlist" aria-pressed={wished}
        aria-label={(wished ? 'Remove from wishlist: ' : 'Add to wishlist: ') + title}
        onClick={() => toggleWishlist(product)}>
        <Heart size={20} fill={wished ? 'currentColor' : 'none'} aria-hidden />
      </button>
      <Link href={productHref(slug, remote)} className="product-card-link">
        <div className="product-card-image-wrap">
          {imageUrl && <img src={imageUrl} alt="" loading="lazy" className="product-card-image" />}
        </div>
        <div className="product-card-body">
          <span className="product-card-category">{category}</span>
          <h3 className="product-card-title">{title}</h3>
          {Number.isFinite(rating) && (
            <div className="product-card-rating">
              <span className="product-card-stars" role="img" aria-label={rating + ' out of 5 stars'}>
                {'★'.repeat(stars)}{'☆'.repeat(5 - stars)}
              </span>
              <strong aria-hidden="true">{rating}</strong>
              {reviewCount != null && <span>({reviewCount})</span>}
            </div>
          )}
          {sellerName && <span className="product-card-seller">Sold by {sellerName}</span>}
        </div>
      </Link>
      <div className="product-card-footer">
        <div className="product-card-price-block">
          <strong className="product-card-price">₹{price.toLocaleString('en-IN')}</strong>
          {mrp != null && mrp > price && <del className="product-card-mrp">₹{mrp.toLocaleString('en-IN')}</del>}
        </div>
        <CartControl product={product} onAddToCart={onAddToCart} />
      </div>
    </article>
  );
}
