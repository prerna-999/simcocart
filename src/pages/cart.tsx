import Link from 'next/link';
import { Container } from 'react-bootstrap';
import { Minus, Plus, ShoppingCart, Trash2 } from 'lucide-react';
import { useCart } from '@/components/hooks/useHeaderState';
import { canAdd, changeCart, productHref } from '@/lib/Header';

const money = (value: number) => '₹' + value.toLocaleString('en-IN');

export default function CartPage() {
  const cart = useCart();
  const count = cart.reduce((sum, { qty }) => sum + qty, 0);
  const total = cart.reduce((sum, { product, qty }) => sum + product.price * qty, 0);
  const mrpTotal = cart.reduce((sum, { product, qty }) => sum + Math.max(product.mrp ?? product.price, product.price) * qty, 0);
  const saving = mrpTotal - total;

  return (
    <div className="cart-page">
      <Container>
        <h1 className="cart-title">
          Your cart{count > 0 && <span>({count} {count === 1 ? 'item' : 'items'})</span>}
        </h1>

        {!cart.length ? (
          <div className="cart-card cart-empty">
            <ShoppingCart size={48} strokeWidth={1.2} aria-hidden />
            <p className="mt-3 mb-0">Your cart is empty.</p>
            <Link href="/search" className="cart-shop">Start shopping</Link>
          </div>
        ) : (
          <div className="cart-layout">
            <ul className="cart-card cart-items">
              {cart.map(({ product, qty, remote, options }) => {
                const inCart = cart.reduce((sum, line) => line.product.slug === product.slug ? sum + line.qty : sum, 0);
                const { slug, title, price, mrp, imageUrl, sellerName } = product;
                const href = productHref(slug, remote);
                return (
                  <li key={slug + options} className="cart-item">
                    <Link href={href} className="cart-image" aria-label={title}>
                      {imageUrl ? <img src={imageUrl} alt="" /> : <ShoppingCart size={24} aria-hidden />}
                    </Link>
                    <div className="cart-info">
                      <Link href={href} className="cart-name">{title}</Link>
                      {options && <span className="cart-muted">{options}</span>}
                      {sellerName && <span className="cart-muted">Sold by {sellerName}</span>}
                      <span className="cart-muted">
                        {money(price)} each {mrp !== undefined && mrp > price && <del>{money(mrp)}</del>}
                      </span>
                      <div className="cart-controls">
                        <div className="cart-stepper">
                          <button type="button" aria-label={'Decrease ' + title} onClick={() => changeCart(slug, -1, undefined, options)}>
                            <Minus size={16} aria-hidden />
                          </button>
                          <span aria-live="polite">{qty}</span>
                          <button type="button" aria-label={'Increase ' + title} disabled={!canAdd(product, inCart)}
                            onClick={() => changeCart(slug, 1, remote ? product : undefined, options)}>
                            <Plus size={16} aria-hidden />
                          </button>
                        </div>
                        <button type="button" className="cart-remove" aria-label={'Remove ' + title} onClick={() => changeCart(slug, -qty, undefined, options)}>
                          <Trash2 size={15} aria-hidden /> Remove
                        </button>
                      </div>
                    </div>
                    <strong className="cart-line-total">{money(price * qty)}</strong>
                  </li>
                );
              })}
            </ul>

            <aside className="cart-card cart-summary">
              <h2>Order summary</h2>
              <div className="cart-row"><span>Price ({count} {count === 1 ? 'item' : 'items'})</span><span>{money(mrpTotal)}</span></div>
              {saving > 0 && <div className="cart-row cart-saving"><span>Discount</span><span>−{money(saving)}</span></div>}
              <div className="cart-row cart-total" aria-live="polite"><span>Total</span><span>{money(total)}</span></div>
              <Link href="/checkout" className="cart-shop">Proceed to checkout</Link>
              <Link href="/search" className="d-block text-center mt-3">Continue shopping</Link>
            </aside>
          </div>
        )}
      </Container>
    </div>
  );
}
