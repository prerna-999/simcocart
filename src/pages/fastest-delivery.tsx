import Head from 'next/head';
import { Container } from 'react-bootstrap';

import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import {
  useHomeCatalog,
  useSearchCatalog,
} from '@/components/hooks/useHomeCatalog';
import { fastest } from '@/lib/merchandising';

export default function FastestDeliveryPage() {
  const { loading, error } = useHomeCatalog();
  const catalog = useSearchCatalog();

  const products = catalog
    .filter((product) => product.delivery?.minutes != null)
    .sort(fastest);

  return (
    <Container className="category-page">
      <Head>
        <title>Fastest Delivery | Simcocart</title>
      </Head>

      {loading ? (
        <p role="status">Loading products…</p>
      ) : error ? (
        <p role="alert">Could not load products. Please refresh to try again.</p>
      ) : (
        <ProductListingLayout
          home
          title="Fastest Delivery"
          products={products}
          defaultSort="fastest"
        />
      )}
    </Container>
  );
}