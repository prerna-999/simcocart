import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import { searchProducts } from '@/data/allProducts';
import ProductListingLayout from '@/components/comman/ProductCard/ProductListingLayout';
import { Container } from 'react-bootstrap';
import { mobiledata } from '@/data/MobileData';
import { mobileFilterConfig } from '@/components/config/mobileFilterConfig';

const Mobile = () => {
  const { products, loading, error } = useHomeCatalog();
  const list = process.env.NEXT_PUBLIC_PRODUCTS_URL?.trim() ? searchProducts('', 'mobiles', products) : mobiledata;
  if (loading || error) return <Container className="py-4" role="status">
    {loading ? 'Loading products…' : 'Could not load products. Please refresh.'}
  </Container>;
  return (
    <Container>
      <ProductListingLayout
        title="Mobiles"
        products={list}
        filters={mobileFilterConfig}
      />
    </Container>
  );
};

export default Mobile;

