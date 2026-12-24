import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';

import HomePage from '@/components/home';
import { useHomeCatalog } from '@/components/hooks/useHomeCatalog';
import { useWishlist } from '@/components/hooks/useWishlist';
import { getProductBySlug } from '@/data/allProducts';
import ProductDetailPage from './[slug]';

export default function Home() {
  const router = useRouter();
  const catalog = useHomeCatalog();
  const saved = useWishlist();
  const slug = router.query.slug;

  if (!router.isReady || typeof slug !== 'string') {
    return <HomePage />;
  }

  const product =
    catalog.products.find((item) => item.slug === slug) ??
    saved.find((item) => item.slug === slug) ??
    getProductBySlug(slug);

  if (product) {
    return <ProductDetailPage product={product} />;
  }

  return (
    <Container className="py-4" role="status">
      {catalog.loading ? 'Loading product…' : 'Product not found.'}
    </Container>
  );
}