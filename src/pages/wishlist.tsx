import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Col, Container, Row } from 'react-bootstrap';
import FavPage from '@/components/favorites';
import ProductCard from '@/components/comman/ProductCard/ProductCard';
import { allProducts } from '@/data/allProducts';
import type { Product } from '@/components/hooks/useProductFilters';

const key = (slug: string) => 'simcocart_wish_' + slug;

export default function WishlistPage() {
  const [items, setItems] = useState<Product[]>();
  useEffect(() => {
    try { setItems(allProducts.filter(p => localStorage.getItem(key(p.slug)) === '1')); }
    catch { setItems([]); }
  }, []);
  const remove = (slug: string) => {
    localStorage.removeItem(key(slug));
    setItems(list => list?.filter(p => p.slug !== slug));
  };

  return (
    <>
      <FavPage />
      <Container className="py-4">
        {items && !items.length && <p>Your wishlist is empty. <Link href="/search">Browse products</Link></p>}
        <Row className="g-3">
          {items?.map(product => (
            <Col xs={6} md={4} lg={3} key={product.slug} className="d-flex flex-column">
              <ProductCard product={product} />
              <button type="button" className="btn btn-link" onClick={() => remove(product.slug)}>Remove</button>
            </Col>
          ))}
        </Row>
      </Container>
    </>
  );
}
