import Link from 'next/link';
import { Col, Container, Row } from 'react-bootstrap';
import ProductCard from '@/components/comman/ProductCard/ProductCard';
import { useWishlist } from '@/components/hooks/useWishlist';

export default function WishlistPage() {
  const items = useWishlist();

  if (!items.length) return (
    <Container className="wish-empty d-flex flex-column align-items-center text-center">
      <svg className="wish-art d-block mx-auto" width="260" height="184" viewBox="0 0 240 170" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="wish-heart" d="M120 148C55 108 42 70 62 48c18-19 46-13 58 9 12-22 40-28 58-9 20 22 7 60-58 100z" />
        <path className="wish-face" d="M98 80v4M142 80v4M108 108q12-11 24 0" />
        <path d="M30 156h180M40 50l-14-8M200 50l14-8" />
      </svg>
      <h1 className="wish-title">Your wishlist is lonely and looking for love.</h1>
      <p>Add products to your wishlist, review them anytime and easily move them to cart.</p>
      <Link href="/search" className="wish-shop">Continue Shopping</Link>
    </Container>
  );

  return (
    <Container className="wish-page catalog-section catalog-listing">
      <Row xs={1} sm={2} lg={3} xl={4} className="g-3">
        {items.map(product => <Col key={product.slug}><ProductCard product={product} /></Col>)}
      </Row>
    </Container>
  );
}
