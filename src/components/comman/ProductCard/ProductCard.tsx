import { productHref } from '@/lib/Header';
import Link from 'next/link';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import type { Product } from '@/components/hooks/useProductFilters';
import CartControl from './CartControl';

interface ProductCardProps {
  product: Product;
  onAddToCart?: (product: Product) => void;
}

export default function ProductCard({ product, onAddToCart }: ProductCardProps) {
  const catalog = useHomeCatalog();
  const remote = !!process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim() && catalog.products.includes(product);
  const { slug, title, category, price, rating, reviewCount, imageUrl, sellerName, mrp } = product;
  const stars = Math.max(0, Math.min(5, Math.round(rating)));

  return (
    <article className="product-card">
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
