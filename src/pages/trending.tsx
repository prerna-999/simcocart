import Head from 'next/head';
import { Container } from 'react-bootstrap';
import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import { useHomeCatalog, useSearchCatalog } from '@/components/hooks/useHomeCatalog';
import { byPopularity, trending } from '@/lib/merchandising';

export default function TrendingPage() {
  const { loading, error } = useHomeCatalog();
  const catalog = useSearchCatalog();
  const flagged = trending(catalog);
  const products = flagged.length ? flagged : [...catalog].sort(byPopularity);

  return (
    <Container className="category-page">
      <Head><title>Trending Now | Simcocart</title></Head>
      {loading ? <p role="status">Loading products…</p>
        : error ? <p role="alert">Could not load products. Please refresh to try again.</p>
        : <ProductListingLayout home title="Trending Now" products={products} />}
    </Container>
  );
}
