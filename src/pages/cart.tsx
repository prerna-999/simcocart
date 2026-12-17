import { useState } from 'react';
import Link from 'next/link';
import { Container } from 'react-bootstrap';
import { Heart, Plus, X } from 'lucide-react';
import { useCart } from '@/components/hooks/useHeaderState';
import { toggleWishlist, useWishlist } from '@/components/hooks/useWishlist';
import { CART_KEY, canAdd, changeCart, productHref } from '@/lib/Header';
import OptionsModal from '@/components/comman/ProductCard/OptionsModal';
import { getProductBySlug } from '@/data/allProducts';
import { getVariantGroups } from '@/data/productOptions';
import { money } from '@/lib/orders';

export default function CartPage() {
  const cart = useCart();
  const wishlist = useWishlist();
  const count = cart.reduce((s, l) => s + l.qty, 0);
  const total = cart.reduce((s, l) => s + l.product.price * l.qty, 0);
  const mrp = cart.reduce((s, l) => s + Math.max(l.product.mrp ?? 0, l.product.price) * l.qty, 0);
  const [adding, setAdding] = useState<{ slug: string; options: string } | null>(null);
  const clear = () => {
    localStorage.removeItem(CART_KEY);
    window.dispatchEvent(new Event('cart-updated'));
  };

  return (
    <div className="cart-page">
      <Container>
        {!cart.length ? (
          <div className="cart-empty d-flex flex-column align-items-center text-center">
            <svg className="cart-art d-block mx-auto" width="260" height="184" viewBox="0 0 240 170" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path className="cart-art-fill" d="M80 62V34h34v28M118 62V46h32v16" />
              <path d="M30 40h24l22 82h96M61 62h127l-14 44H73" />
              <circle cx="88" cy="140" r="9" /><circle cx="160" cy="140" r="9" />
              <path d="M104 80v2M142 80v2M112 98q11-10 22 0M10 156h220" />
            </svg>
            <h1>Your cart is empty.</h1>
            <p>Looks like you haven&apos;t added anything yet. Explore our latest styles.</p>
            <Link href="/search" className="cart-shop">Continue Shopping</Link>
          </div>
        ) : (
          <div className="cart-layout">
            <div>
              <div className="cart-head">
                <h1>{count} {count === 1 ? 'item' : 'items'}</h1>
                <button type="button" className="cart-link" onClick={clear}>Clear cart</button>
              </div>
              {cart.map(({ product, qty, remote, options }) => {
                const { slug, title, price, imageUrl } = product;
                const was = product.mrp ?? price;
                const href = productHref(slug, remote);
                const remove = () => changeCart(slug, -qty, undefined, options);
                const inCart = cart.reduce((s, l) => l.product.slug === slug ? s + l.qty : s, 0);
                const base = remote ? product : getProductBySlug(slug) ?? product;
                const groups = getVariantGroups(base, !remote);
                const chosen: Record<string, string> = Object.fromEntries(options.split(', ').filter(Boolean).map(x => x.split(': ')));
                const current = remote ? product : undefined;
                // Changing a dropdown swaps this line to the new variant
                const swap = (label: string, value: string) => {
                  const next = { ...chosen, [label]: value };
                  const picks = groups.flatMap(g => g.options.filter(o => o.value === next[g.label]));
                  const extra = picks.reduce((s, o) => s + (o.price ?? 0), 0);
                  const stocks = picks.flatMap(o => o.stock === undefined ? [] : [o.stock]);
                  const variantStock = stocks.length ? Math.min(...stocks) : undefined;
                  const text = groups.filter(g => next[g.label]).map(g => g.label + ': ' + next[g.label]).join(', ');
                  const room = (variantStock ?? Infinity) - (cart.find(l => l.product.slug === slug && l.options === text)?.qty ?? 0);
                  if (room < 1) return;
                  remove();
                  changeCart(slug, Math.min(qty, room), current, text, {
                    price: base.price + extra, mrp: base.mrp ? base.mrp + extra : undefined,
                    imageUrl: picks.find(o => o.image)?.image ?? base.imageUrl, variantStock,
                  });
                };
                const most = Math.max(qty, Math.min(10, qty + (product.stock === undefined ? 10 : product.stock - inCart)));
                return (
                  <div key={slug + options} className="cart-item">
                    <Link href={href} className="cart-image">{imageUrl && <img src={imageUrl} alt={title} />}</Link>
                    <div className="cart-info">
                      <Link href={href} className="cart-name">{title}</Link>
                      <div>
                        <strong>{money(price)}</strong>{' '}
                        {was > price && <><del>{money(was)}</del> <b>{Math.round((1 - price / was) * 100)}% OFF</b></>}
                      </div>
                      <div className="cart-selects">
                        {groups.map(g => (
                          <label key={g.label}>{g.label}:
                            <select value={chosen[g.label] ?? ''} onChange={e => swap(g.label, e.target.value)}>
                              {!chosen[g.label] && <option value="" disabled>Select</option>}
                              {g.options.map(o => <option key={o.value} value={o.value} disabled={o.stock === 0}>{o.value}</option>)}
                            </select>
                          </label>
                        ))}
                        <label>Qty:
                          <select value={qty} onChange={e => changeCart(slug, Number(e.target.value) - qty, current, options)}>
                            {Array.from({ length: most }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                          </select>
                        </label>
                      </div>
                      <div className="cart-controls">
                        <button type="button" className="cart-link" onClick={() => {
                          if (!wishlist.some(p => p.slug === slug)) toggleWishlist(product);
                          remove();
                        }}><Heart size={14} /> Move to Wishlist</button>
                        {groups.length > 0 && <button type="button" className="cart-link cart-another" disabled={!canAdd(product, inCart)}
                          onClick={() => setAdding({ slug, options })}><Plus size={14} /> Add another</button>}
                      </div>
                    </div>
                    <div className="cart-end">
                      <button type="button" className="cart-link" aria-label={'Remove ' + title} onClick={remove}><X size={18} /></button>
                      <strong>{money(price * qty)}</strong>
                    </div>
                    {adding?.slug === slug && adding.options === options && (
                      <OptionsModal another product={base} groups={groups} cart={cart.filter(l => l.product.slug === slug)}
                        onHide={() => setAdding(null)}
                        onConfirm={(text, n, line) => { changeCart(slug, n, current, text, line); setAdding(null); }} />
                    )}
                  </div>
                );
              })}
              <Link href="/search" className="cart-continue">← Continue Shopping</Link>
            </div>
            <aside className="cart-card cart-summary">
              <h2>Price Details</h2>
              <div className="cart-row"><span>Total MRP ({count} {count === 1 ? 'item' : 'items'})</span><span>{money(mrp)}</span></div>
              <div className="cart-row"><span>Discount on MRP</span><span className="cart-save">− {money(mrp - total)}</span></div>
              <div className="cart-row"><span>Shipping</span><span>Calculated at checkout</span></div>
              <div className="cart-row cart-total"><span>Total Amount</span><span>{money(total)}</span></div>
              <p>{total < 999 ? `Add ${money(999 - total)} more for free shipping on prepaid orders.` : 'Free shipping on prepaid orders.'}</p>
              {mrp > total && <p className="cart-save">You&apos;ll save {money(mrp - total)} on this order.</p>}
              <p>Inclusive of all taxes.</p>
              <Link href="/checkout" className="cart-shop w-100">Place Order</Link>
            </aside>
          </div>
        )}
      </Container>
    </div>
  );
}
