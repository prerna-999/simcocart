import { PageSkeleton } from "@/components/feedback";
import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';
import { readUserName } from '@/lib/Header';
import { readOrders, money, type Order } from '@/lib/orders';
import PriceBreakup from '@/components/cart/PriceBreakup';
import { loginHref } from '@/lib/redirect';

export default function OrderSuccess() {
  const router = useRouter();
  const [order, setOrder] = useState<Order | null>();
  const title = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!router.isReady) return;

    if (!readUserName()) {
      void router.replace(loginHref('/orders'));
      return;
    }

    setOrder(readOrders().find((o) => o.id === router.query.id) || null);
  }, [router.isReady, router.query.id, router]);

  useEffect(() => {
    if (order) title.current?.focus();
  }, [order]);

  if (order === undefined) return <PageSkeleton label="Loading order confirmation…" />;

  return (
    <Container className="cart-page order-success-page">
      <Head>
        <title>Order placed | Simcocart</title>
      </Head>

      {!order ? (
        <section className="cart-card">
          <h1>Order not found</h1>
          <Link href="/orders">View your orders</Link>
        </section>
      ) : (
        <>
          <section className="cart-card text-center" role="status">
            <span className="checkout-success-icon" aria-hidden="true">
              ✓
            </span>
            <h1 ref={title} tabIndex={-1}>
              Order placed successfully
            </h1>
            <p>
              {order.id} · {new Date(order.at).toLocaleString('en-IN')}
            </p>
          </section>

          <div className="cart-layout">
            <section className="cart-card">
              <details>
                <summary>Items ({order.items.length})</summary>
                {order.items.map((item, i) => (
                  <div className="cart-row" key={i}>
                    {item.title} {item.options} × {item.qty}
                    <strong>{money(item.price * item.qty)}</strong>
                  </div>
                ))}
              </details>

              <h2>Delivery address</h2>
              <p>
                {order.addressLabel} · {order.address.name}
                <br />
                {order.address.line}, {order.address.city} – {order.address.pincode}
                <br />
                {order.address.phone}
              </p>

              <h2>Delivery option</h2>
              <p>
                {order.fast ? 'Fastest delivery' : 'Standard delivery'} · {order.eta}
              </p>

              <h2>Payment</h2>
              <p>
                {order.paymentLabel || order.payment} ·{' '}
                {order.paymentStatus === 'paid'
                  ? 'Paid'
                  : order.paymentStatus === 'pending_cod'
                    ? 'Pay on delivery'
                    : ''}
              </p>
            </section>

            <aside className="cart-card">
              <h2>Order Summary</h2>
              {order.pricing ? (
                <PriceBreakup pricing={order.pricing} />
              ) : (
                <strong>{money(order.total)}</strong>
              )}

              <div className="d-flex flex-wrap gap-3 mt-3">
                <Link
                  className="cart-shop"
                  href={'/orders/' + encodeURIComponent(order.id)}
                >
                  Track order
                </Link>
                <Link
                  className="cart-continue"
                  href={'/orders/' + encodeURIComponent(order.id) + '/invoice'}
                >
                  View invoice
                </Link>
                <Link className="cart-continue" href="/search">
                  Continue shopping
                </Link>
              </div>
            </aside></div>
        </>
      )}
    </Container>
  );
}