'use client';
import { Product } from '@/components/hooks/useProductFilters';
import ProductCard from '@/components/comman/ProductCard/ProductCard';

interface ProductGridProps {
  products: Product[];
  onAddToCart?: (product: Product) => void;
  ranks?: Record<string, number>;
}

export default function ProductGrid({ products, onAddToCart, ranks }: ProductGridProps) {
  if (products.length === 0) {
    return (
      <div className="product-grid-empty">
        <p>No products match the selected filters.</p>
      </div>
    );
  }

  return (
    <div className="product-grid">
      {products.map((product) => (
        <ProductCard
          key={product.slug}
          product={product}
          onAddToCart={onAddToCart}
          rank={ranks?.[product.slug]}
        />
      ))}
    </div>
  );
}