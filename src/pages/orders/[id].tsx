import { useState, type FormEvent } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container, Form } from 'react-bootstrap';
import { useOrdersData } from '@/components/hooks/useOrder';
import { StatusBadge, FastestBadge } from '@/components/orders/OrderBadges';
import PriceBreakup from '@/components/cart/PriceBreakup';
import {
  money,
  orderStatus,
  isFastest,
  estimatedDelivery,
  trackingInfo,
  trackingEvents,
  stepOf,
  saveOrder,
  type Order,
} from '@/lib/orders';

export default function OrderDetails() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const path = '/orders/' + encodeURIComponent(id);
  const orders = useOrdersData(path);
  const [updated, setUpdated] = useState<Order>();
  const [copied, setCopied] = useState('');
  const stored = orders?.find((o) => o.id === id);
  const o =
    stored && updated?.id === id
      ? { ...stored, items: updated.items, returnReason: updated.returnReason }
      : stored;

  if (!orders || !router.isReady) return null;

  if (!o) {
    return (
      <Container>
        <h1>Order not found</h1>
        <Link href="/orders">All orders</Link>
      </Container>
    );
  }

  const order = o;
  const info = trackingInfo(o);

  function submit(
    e: FormEvent<HTMLFormElement>,
    apply: (data: FormData) => Order,
  ) {
    e.preventDefault();
    const next = apply(new FormData(e.currentTarget));
    saveOrder(next);
    setUpdated(next);
  }

  return (
    <Container className="cart-page orders-page">
      <Head>
        <title>{'Order ' + id + ' | Simcocart'}</title>
      </Head>

      <Link href="/orders">← All orders</Link>

      <section className={'cart-card ' + (isFastest(o) ? 'orders-card-fast' : '')}>
        <h1>Order {id}</h1>
        <p>{new Date(o.at).toLocaleString('en-IN')}</p>
        <div role="status">
          <StatusBadge status={orderStatus(o)} /> {isFastest(o) && <FastestBadge />}
        </div>
        <div className="orders-actions">
          <Link href={path + '/invoice'}>View invoice</Link>
          <Link href="/customer-service">Need help?</Link>
        </div>
      </section>

      <section id="tracking" className="cart-card">
        <h2>Track order</h2>
        <p>
          {info.courier} · {info.trackingId}{' '}
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(info.trackingId);
                setCopied('Copied');
              } catch {
                setCopied('Copy unavailable');
              }
            }}
          >
            Copy
          </button>{' '}
          <span role="status">{copied}</span>
        </p>
        {isFastest(o) && <p>Fast-track delivery</p>}
        <p>{estimatedDelivery(o)}</p>
        <small>Demo tracking</small>
        <ol className="orders-timeline">
          {trackingEvents(o).map((e, i) => (
            <li
              key={i}
              className={'orders-' + e.state}
              aria-current={e.state === 'current' ? 'step' : undefined}
            >
              <strong>{e.label}</strong>
              <div>
                {e.at !== undefined
                  ? new Date(e.at).toLocaleString('en-IN')
                  : e.note || 'Pending'}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="cart-card">
        <h2>Items</h2>
        {o.items.map((item, index) => (
          <div key={index} className="border-bottom py-3">
            <div className="orders-item">
              {item.imageUrl && <img src={item.imageUrl} alt="" />}
              <div>
                <Link href={'/product/' + item.slug}>{item.title}</Link>
                <p>
                  {item.options} · Qty {item.qty} · {money(item.price)} each
                </p>
                <strong>{money(item.price * item.qty)}</strong>
              </div>
            </div>

            {item.review ? (
              <p>
                Your review: {item.review.rating}★ {item.review.text}
              </p>
            ) : (
              stepOf(o) === 3 && (
                <Form
                  className="orders-actions"
                  onSubmit={(e) =>
                    submit(e, (data) => ({
                      ...order,
                      items: order.items.map((it, i) =>
                        i === index
                          ? {
                              ...it,
                              review: {
                                rating: Number(data.get('rating')),
                                text: String(data.get('text')),
                              },
                            }
                          : it,
                      ),
                    }))
                  }
                >
                  <Form.Select name="rating" aria-label="Rating">
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {n}★
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Control
                    name="text"
                    aria-label="Review"
                    placeholder="Write a review"
                  />
                  <button>Save review</button>
                </Form>
              )
            )}
          </div>
        ))}
      </section>

      <div className="orders-grid">
        <section className="cart-card">
          <h2>Delivery address</h2>
          <p>
            {o.addressLabel} {o.address.name}
            <br />
            {o.address.line}, {o.address.city} {o.address.pincode}
            <br />
            {o.address.phone}
          </p>

          <h2>Payment</h2>
          <p>
            {o.paymentLabel || o.payment} ·{' '}
            {o.paymentStatus === 'paid'
              ? 'Paid'
              : o.paymentStatus === 'pending_cod'
                ? 'Pay on delivery'
                : ''}
          </p>
        </section>

        <section className="cart-card">
          <h2>Price details</h2>
          {o.pricing ? (
            <PriceBreakup pricing={o.pricing} />
          ) : (
            <p>Total paid: {money(o.total)}</p>
          )}
        </section>
      </div>

      <section className="cart-card">
        <h2>Returns</h2>
        {o.returnReason ? (
          <p>Return requested: {o.returnReason}. Refund pending.</p>
        ) : stepOf(o) === 3 ? (
          <Form
            className="orders-actions"
            onSubmit={(e) =>
              submit(e, (data) => ({
                ...order,
                returnReason: String(data.get('reason')),
              }))
            }
          >
            <Form.Select name="reason" required aria-label="Return reason">
              <option value="">Return reason</option>
              <option>Damaged item</option>
              <option>Wrong item</option>
              <option>No longer needed</option>
            </Form.Select>
            <button>Request return</button>
          </Form>
        ) : (
          <p>Returns available after delivery.</p>
        )}
      </section>
    </Container>
  );
}