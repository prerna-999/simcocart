import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Col, Container, Form, Row } from 'react-bootstrap';
import { useCart } from '@/components/hooks/useHeaderState';
import { CART_KEY } from '@/lib/Header';
import { money, saveOrder, toItems } from '@/lib/orders';

const fields = [
  ['name', 'Full name', 'name', '.*\\S.*', 6],
  ['phone', 'Mobile number', 'tel', '[6-9][0-9]{9}', 6],
  ['line', 'House no., street, area', 'street-address', '.*\\S.*', 12],
  ['city', 'City', 'address-level2', '.*\\S.*', 6],
  ['pincode', 'PIN code', 'postal-code', '[1-9][0-9]{5}', 6],
] as const;

export default function CheckoutPage() {
  const cart = useCart();
  const router = useRouter();
  const [error, setError] = useState('');
  const total = cart.reduce((sum, line) => sum + line.product.price * line.qty, 0);

  const place = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    const { name, phone, line, city, pincode, speed, payment } = data;
    try {
      saveOrder({ id: 'SC' + Date.now(), at: Date.now(), items: toItems(cart), total,
        fast: speed === 'fast', payment, address: { name, phone, line, city, pincode } });
      localStorage.removeItem(CART_KEY);
      window.dispatchEvent(new Event('cart-updated'));
      router.push('/orders');
    } catch {
      setError('Could not save the order. Enable browser storage and try again.');
    }
  };

  if (!cart.length) return (
    <Container className="py-5 text-center">
      <p>Your cart is empty.</p>
      <Link href="/search">Start shopping</Link>
    </Container>
  );

  return (
    <Container className="py-4">
      <h1 className="cart-title">Checkout</h1>
      <Form onSubmit={place} className="cart-layout">
        <div className="cart-card p-3 p-md-4">
          <h2 className="h5">Delivery address</h2>
          <Row className="g-3 mb-4">
            {fields.map(([key, label, autoComplete, pattern, md]) => (
              <Col xs={12} md={md} key={key}>
                <Form.Label htmlFor={key}>{label}</Form.Label>
                <Form.Control id={key} name={key} autoComplete={autoComplete} pattern={pattern} required />
              </Col>
            ))}
          </Row>
          <h2 className="h5">Delivery preference</h2>
          <Form.Check type="radio" name="speed" id="standard" value="standard" label="Standard delivery" defaultChecked />
          <Form.Check type="radio" name="speed" id="fast" value="fast" label="Fastest delivery" className="mb-4" />
          <h2 className="h5">Payment</h2>
          {['Cash on delivery', 'UPI (demo)', 'Card (demo)', 'Wallet (demo)'].map((label, i) => (
            <Form.Check key={label} type="radio" name="payment" id={'pay' + i} value={label} label={label} defaultChecked={!i} />
          ))}
          <small className="d-block mt-2">Demo checkout: no money is charged.</small>
        </div>
        <aside className="cart-card cart-summary p-3">
          <h2 className="h5">Order summary</h2>
          {toItems(cart).map(item => (
            <div className="d-flex justify-content-between gap-3 mb-2" key={item.slug + item.options}>
              <span className="text-break">{item.title} × {item.qty}</span><span>{money(item.price * item.qty)}</span>
            </div>
          ))}
          <div className="d-flex justify-content-between fw-bold border-top pt-2"><span>Total</span><span>{money(total)}</span></div>
          {error && <p role="alert" className="text-danger mt-2">{error}</p>}
          <button type="submit" className="cart-shop border-0 w-100">Place order</button>
        </aside>
      </Form>
    </Container>
  );
}
