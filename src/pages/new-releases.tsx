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
import { newReleases } from '@/lib/merchandising';

const first = (value?: string | string[]) =>
  (Array.isArray(value) ? value[0] : value)?.trim() || '';

export default function NewReleasesPage() {
  const { query } = useRouter();
  const { loading, error } = useHomeCatalog();
  const catalog = useSearchCatalog();
  const category = first(query.category);

  // Newest createdAt first; products without a valid date go last.
  const products = useMemo(
    () => newReleases(searchProducts('', category, catalog)),
    [category, catalog],
  );

  const title =
    'New Releases' + (category ? ' in ' + category.replaceAll('-', ' ') : '');

  return (
    <Container className="category-page">
      <Head>
        <title>New Releases | Simcocart</title>
      </Head>

      <nav className="category-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <span>New Releases</span>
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
          defaultSort="newest"
          clearNow
        />
      )}
    </Container>
  );
}