import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useState } from 'react';
import { Container } from 'react-bootstrap';

import PriceBreakup from '@/components/cart/PriceBreakup';
import { PageSkeleton } from '@/components/feedback';
import { useOrdersData } from '@/components/hooks/useOrder';
import { StatusBadge, FastestBadge } from '@/components/orders/OrderBadges';
import OrderItemReviews from '@/components/orders/OrderItemReviews';
import ReturnsCard from '@/components/orders/ReturnsCard';
import {
  money,
  orderStatus,
  isFastest,
  estimatedDelivery,
  trackingInfo,
  trackingEvents,
  type Order,
} from '@/lib/orders';
import { eligibility, hasReturn } from '@/lib/returns';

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
      ? { ...stored, items: updated.items, returns: updated.returns }
      : stored;

  if (!orders || !router.isReady)
    return <PageSkeleton label="Loading order details…" />;

  if (!o) {
    return (
      <Container>
        <h1>Order not found</h1>
        <Link href="/orders">All orders</Link>
      </Container>
    );
  }

  const info = trackingInfo(o);

  return (
    <Container className="cart-page orders-page">
      <Head>
        <title>{'Order ' + id + ' | Simcocart'}</title>
      </Head>

      <Link className="back-btn" href="/orders">
        ← All orders
      </Link>

      <section
        className={'cart-card ' + (isFastest(o) ? 'orders-card-fast' : '')}
      >
        <h1>Order {id}</h1>
        <p>{new Date(o.at).toLocaleString('en-IN')}</p>
        <div role="status">
          <StatusBadge
            status={hasReturn(o) ? 'return_requested' : orderStatus(o)}
          />{' '}
          {isFastest(o) && <FastestBadge />}
        </div>
        <div className="orders-actions">
          <Link href={path + '/invoice'}>View invoice</Link>
          <Link href="/help-support">Need help?</Link>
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
        {o.deliverySlot && <p>Preferred time slot: {o.deliverySlot}</p>}
        {o.deliveryInstructions && (
          <p className="orders-delivery-instructions">
            Delivery instructions: {o.deliveryInstructions}
          </p>
        )}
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
                {eligibility(o, item).eligible && (
                  <div className="orders-actions">
                    <Link href={path + '/return?item=' + index}>
                      Return or replace
                    </Link>
                  </div>
                )}
              </div>
            </div>

            <OrderItemReviews order={o} index={index} onChange={setUpdated} />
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

      <ReturnsCard order={o} onChange={setUpdated} />
    </Container>
  );
}