import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import { Container } from 'react-bootstrap';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';

const HomeProduct = () => {
  const { products, loading, error } = useHomeCatalog();
  if (loading || error) return (
    <Container className="py-4" role="status">
      {loading ? 'Loading products…' : 'Could not load products. Please refresh to try again.'}
    </Container>
  );
  return (
    <Container fluid>
      <ProductListingLayout home title="Products For You" products={products} />
    </Container>
  );
};

export default HomeProduct;