import { useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';
import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import { useHomeCatalog, useSearchCatalog } from '@/components/hooks/useHomeCatalog';
import { searchProducts } from '@/data/allProducts';
import { trending } from '@/lib/merchandising';

const first = (value?: string | string[]) => (Array.isArray(value) ? value[0] : value)?.trim() || '';

export default function SearchPage() {
  const { query } = useRouter();
  const { loading, error, settings } = useHomeCatalog();
  const catalog = useSearchCatalog();
  const q = first(query.q);
  const category = first(query.category);
  const seller = first(query.seller);
  const popular = query.collection === 'trending';
  const products = useMemo(() => {
    const matches = searchProducts(q, category, catalog);
    const filtered = seller ? matches.filter(p => p.sellerId === seller) : matches;
    return popular ? trending(filtered) : filtered;
  }, [q, category, seller, popular, catalog]);
  const heading = popular ? settings?.sections?.trending?.title || 'Trending products'
    : settings?.sellers?.find(store => store.id === seller)?.name || 'Products';
  const title = (q ? 'Results for “' + q + '”' : heading) + (category ? ' in ' + category.replaceAll('-', ' ') : '');

  return (
    <Container className="category-page">
      <nav className="category-breadcrumb" aria-label="Breadcrumb">
        <Link href="/">Home</Link> / <span>Search</span>
      </nav>
      {loading ? <p role="status">Loading products…</p> : error ?
        <p role="alert">Could not load the full catalog. Please refresh to try again.</p> :
        <ProductListingLayout key={JSON.stringify([q, category, seller, popular])} home title={title} products={products} />}
    </Container>
  );
}
