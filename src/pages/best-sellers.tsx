import { useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';
import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import {
  useHomeCatalog,
  useSearchCatalog,
} from '@/components/hooks/useHomeCatalog';
import { searchProducts } from '@/data/allProducts';
import { bestSellers } from '@/lib/merchandising';

const first = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || '';

const BADGES = 10;

export default function BestSellersPage() {
  const { query } = useRouter();
  const { loading, error } = useHomeCatalog();
  const catalog = useSearchCatalog();
  const category = first(query.category);

  // Ranked by popularity, then reviewCount, then rating (see popularityScore).
  const products = useMemo(
    () => bestSellers(searchProducts('', category, catalog)),
    [category, catalog],
  );

  const ranks = useMemo(
    () =>
      Object.fromEntries(
        products.slice(0, BADGES).map((product, index) => [product.slug, index + 1]),
      ),
    [products],
  );

  const title =
    'Best Sellers' + (category ? ' in ' + category.replaceAll('-', ' ') : '');

  return (
    <Container className="category-page">
      <Head>
        <title>Best Sellers | Simcocart</title>
      </Head>

      <nav className="category-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <span>Best Sellers</span>
      </nav>

      {loading ? (
        <p role="status">Loading products…</p>
      ) : error ? (
        <p role="alert">
          Could not load the full catalog. Please refresh to try again.
        </p>
      ) : (
        <ProductListingLayout
          key={category}
          home
          title={title}
          products={products}
          defaultSort="popularity"
          clearNow
          ranks={ranks}
        />
      )}
    </Container>
  );
}