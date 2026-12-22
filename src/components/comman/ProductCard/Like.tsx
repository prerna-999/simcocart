import { allProducts } from '@/data/allProducts';
import { categoryProducts } from '@/data/categoryCatalog';
import { parentOf } from '@/data/productDetailDemo';
import type { Product } from '@/components/hooks/useProductFilters';
import ProductGrid from './ProductGrid';

const same = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '');

export default function YouMayAlsoLike({ currentProduct }: { currentProduct: Product }) {
  const parent = parentOf(currentProduct);
  const siblings = [...allProducts, ...categoryProducts].filter(
    (p) => p.slug !== currentProduct.slug && parentOf(p) === parent,
  );
  const sameSub = (p: Product) => same(p.category) === same(currentProduct.category);
  const picks = [...siblings.filter(sameSub), ...siblings.filter((p) => !sameSub(p))].slice(0, 4);
  if (!picks.length) return null;
  return (
    <section className="product-detail-about-section" aria-labelledby="you-may-also-like">
      <h2 id="you-may-also-like">You may also like</h2>
      <ProductGrid products={picks} />
    </section>
  );
}
