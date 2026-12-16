import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import { searchProducts } from '@/data/allProducts';
import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import { Container } from 'react-bootstrap';
import { ElectronicsProducts } from '@/data/ElectronicsProducts';

const Electronics = () => {
  const { products, loading, error } = useHomeCatalog();
  const list = process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim() ? searchProducts('', 'electronics', products) : ElectronicsProducts;
  if (loading || error) return <Container className="py-4" role="status">
    {loading ? 'Loading products…' : 'Could not load products. Please refresh.'}
  </Container>;
  return (
    <Container>
      <ProductListingLayout
        title="Electronics"
        products={list}
      />
    </Container>
  );
};

export default Electronics;
