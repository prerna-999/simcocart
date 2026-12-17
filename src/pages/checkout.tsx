import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';
import { useCart } from '@/components/hooks/useHeaderState';
import { CART_KEY, readUserName } from '@/lib/Header';
import { money, saveOrder, toItems } from '@/lib/orders';

type Address = { name: string; phone: string; email: string; line: string; city: string; pincode: string };
const fields = [
  ['name', 'Full name', '.*\\S.*'], ['phone', 'Mobile number', '[6-9][0-9]{9}'], ['email', 'Email (optional)', '.*@.*'],
  ['line', 'House no., street, area', '.*\\S.*'], ['city', 'City', '.*\\S.*'], ['pincode', 'PIN code', '[1-9][0-9]{5}'],
] as const;

export default function CheckoutPage() {
  const cart = useCart();
  const router = useRouter();
  const [user, setUser] = useState<string | null>();
  const [list, setList] = useState<Address[]>([]);
  const [picked, setPicked] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);
  const [payment, setPayment] = useState('');
  const key = 'simcocart_addresses_' + user;

  useEffect(() => {
    const name = readUserName();
    setUser(name);
    if (!name) { router.replace('/profile'); return; }
    try { setList(JSON.parse(localStorage.getItem('simcocart_addresses_' + name) || '[]')); } catch { setList([]); }
  }, [router]);

  const total = cart.reduce((s, l) => s + l.product.price * l.qty, 0);
  const mrp = cart.reduce((s, l) => s + Math.max(l.product.mrp ?? 0, l.product.price) * l.qty, 0);
  const shipping = payment === 'UPI' && total >= 999 ? 0 : 79;
  const address = list[picked];

  const save = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Address;
    const index = editing! < 0 ? list.length : editing!;
    const next = [...list];
    next[index] = data;
    setList(next);
    setPicked(index);
    setEditing(null);
    localStorage.setItem(key, JSON.stringify(next));
  };

  const confirm = () => {
    saveOrder({ id: 'SC' + Date.now(), at: Date.now(), items: toItems(cart), total: total + shipping, fast: false, payment, address });
    localStorage.removeItem(CART_KEY);
    window.dispatchEvent(new Event('cart-updated'));
    router.push('/orders');
  };

  if (!user) return null;
  if (!cart.length) return <Container className="py-5 text-center"><p>Your cart is empty.</p><Link href="/search">Continue Shopping</Link></Container>;

  return (
    <Container className="cart-page">
      <h1>Checkout</h1>
      <div className="cart-layout">
        <div>
          <section className="cart-card">
            <h2>Shipping Address</h2>
            {list.map((a, i) => (
              <div key={i} className={'cart-option' + (i === picked ? ' active' : '')}>
                <label>
                  <input type="radio" name="address" checked={i === picked} onChange={() => setPicked(i)} />
                  <span><strong>{a.name}</strong><br />{a.line}, {a.city} – {a.pincode}<br />{a.phone} {a.email}</span>
                </label>
                <button type="button" className="cart-link" onClick={() => setEditing(i)}>Edit</button>
              </div>
            ))}
            {editing === null ? (
              <button type="button" className="cart-add" onClick={() => setEditing(-1)}>+ Add a new address</button>
            ) : (
              <form key={editing} onSubmit={save} className="cart-form">
                {fields.map(([id, label, pattern]) => (
                  <input key={id} name={id} aria-label={label} placeholder={label} pattern={pattern} required={id !== 'email'}
                    defaultValue={list[editing]?.[id] ?? (id === 'name' ? user : '')} />
                ))}
                <button type="submit" className="cart-shop">Save address</button>
                <button type="button" className="cart-link" onClick={() => setEditing(null)}>Cancel</button>
              </form>
            )}
          </section>
          <section className="cart-card">
            <h2>Shipping Method</h2>
            <div className="cart-option active"><span><strong>Standard Delivery</strong><br />Metro 3–5 business days, other 5–7 business days</span><strong>{money(shipping)}</strong></div>
          </section>
          <section className="cart-card">
            <h2>Payment Method</h2>
            {[['UPI', 'Demo only: no money is charged'], ['Cash on Delivery', 'Pay when your order arrives']].map(([name, note]) => (
              <label key={name} className={'cart-option' + (payment === name ? ' active' : '')}>
                <input type="radio" name="payment" checked={payment === name} onChange={() => setPayment(name)} />
                <span><strong>{name}</strong><br />{note}</span>
              </label>
            ))}
          </section>
        </div>
        <aside className="cart-card cart-summary">
          <h2>Order Summary</h2>
          {cart.map(({ product, qty, options }) => (
            <div key={product.slug + options} className="cart-mini">
              {product.imageUrl && <img src={product.imageUrl} alt="" />}
              <span>{product.title}<br />{options} × {qty}</span><strong>{money(product.price * qty)}</strong>
            </div>
          ))}
          <div className="cart-row"><span>Total MRP</span><span>{money(mrp)}</span></div>
          <div className="cart-row"><span>Discount on MRP</span><span>− {money(mrp - total)}</span></div>
          <div className="cart-row"><span>Shipping</span><span>{money(shipping)}</span></div>
          <div className="cart-row cart-total"><span>Total Amount</span><span>{money(total + shipping)}</span></div>
          <p>Deliver to: {address ? `${address.name}, ${address.line}, ${address.city}` : 'Add an address'}<br />Shipping: Standard Delivery<br />Payment: {payment || 'Select a payment method'}</p>
          <button type="button" className="cart-shop w-100" disabled={!address || !payment || editing !== null} onClick={confirm}>Confirm Order</button>
          <Link href="/cart" className="cart-link">← Back to cart</Link>
        </aside>
      </div>
    </Container>
  );
}
