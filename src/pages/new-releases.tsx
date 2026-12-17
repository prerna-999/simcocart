import { useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { Container } from 'react-bootstrap';
import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import { useHomeCatalog, useSearchCatalog } from '@/components/hooks/useHomeCatalog';
import type { Product } from '@/components/hooks/useProductFilters';

const LIMIT = 24;
const added = (p: Product) => Date.parse(String(p.createdAt ?? '')) || 0;

// Products marked isNew or carrying createdAt come first (newest on top).
// Without those fields, the last products in the catalogue are shown.
function newest(products: Product[]) {
  const marked = products.filter(p => p.isNew === true || added(p));
  const list = marked.length ? marked : [...products].reverse();
  return [...list].sort((a, b) => added(b) - added(a)).slice(0, LIMIT);
}

export default function NewReleasesPage() {
  const { loading, error } = useHomeCatalog();
  const catalog = useSearchCatalog();
  const products = useMemo(() => newest(catalog), [catalog]);

  return (
    <Container className="category-page">
      <Head><title>New Releases | Simcocart</title></Head>
      <nav className="category-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <span>New Releases</span>
      </nav>
      {loading ? <p role="status">Loading products…</p> : error ?
        <p role="alert">Could not load the products. Please refresh to try again.</p> :
        <ProductListingLayout home title="New Releases" products={products} />}
    </Container>
  );
}
