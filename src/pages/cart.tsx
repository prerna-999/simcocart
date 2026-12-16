import Link from 'next/link';
import { Container } from 'react-bootstrap';
import { useCart } from '@/components/hooks/useHeaderState';
import { canAdd, changeCart, productHref } from '@/lib/Header';

export default function CartPage() {
  const cart = useCart();
  const total = cart.reduce((sum, { product, qty }) => sum + product.price * qty, 0);

  return (
    <Container className="py-4">
      <h1 className="product-listing-title mb-4">Your cart</h1>
      {!cart.length && <p>Your cart is empty.</p>}
      {cart.map(({ product, qty, remote }) => {
        const { slug, title, price } = product;
        return (
          <div key={slug} className="d-flex flex-wrap align-items-center gap-3 mb-4">
            <div className="flex-grow-1">
              <Link href={productHref(slug, remote)}>{title}</Link>
              <div>₹{price} each</div>
            </div>
            <div className="d-flex align-items-center gap-2">
              <button className="pincode-apply" aria-label={'Decrease ' + title} onClick={() => changeCart(slug, -1)}>−</button>
              <span>{qty}</span>
              <button className="pincode-apply" disabled={!canAdd(product, qty)} aria-label={'Increase ' + title} onClick={() => changeCart(slug, 1, remote ? product : undefined)}>+</button>
              <button className="sidebar-link sidebar-link-btn" aria-label={'Remove ' + title} onClick={() => changeCart(slug, -qty)}>Remove</button>
            </div>
            <strong>₹{price * qty}</strong>
          </div>
        );
      })}
      {cart.length > 0 && <h2 className="h5 text-end" aria-live="polite">Total ₹{total}</h2>}
      <Link href="/search">Continue shopping</Link>
    </Container>
  );
}
