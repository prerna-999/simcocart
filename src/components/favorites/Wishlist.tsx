import Link from 'next/link';
import { Container } from 'react-bootstrap';
import { Heart } from 'lucide-react';
import ProductGrid from '@/components/comman/ProductCard/ProductGrid';
import { useWishlist } from '@/components/hooks/useWishlist';

export default function Wishlist() {
  const products = useWishlist();
  return (
    <Container className="wishlist-products">
      <h2>Saved products ({products.length})</h2>
      {products.length ? <ProductGrid products={products} /> : (
        <div className="wishlist-empty">
          <Heart size={36} aria-hidden />
          <h3>Your wishlist is empty</h3>
          <p>Tap the heart on a product to save it here.</p>
          <Link href="/" className="product-card-add-btn">Continue Shopping</Link>
        </div>
      )}
    </Container>
  );
}
