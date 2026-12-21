import { PageSkeleton } from "@/components/feedback";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container, ProgressBar } from 'react-bootstrap';
import {
  money,
  orderStatus,
  isFastest,
  estimatedDelivery,
  stepOf,
  type Order,
} from '@/lib/orders';
import { StatusBadge, FastestBadge } from '@/components/orders/OrderBadges';
import { hasReturn } from '@/lib/returns';
import { useOrdersData } from '@/components/hooks/useOrder';

const chips = ['all', 'active', 'delivered', 'returns', 'fastest'];

const matches = (o: Order, s: string) =>
  s === 'all' ||
  (s === 'active' &&
    ['placed', 'shipped', 'out_for_delivery'].includes(orderStatus(o))) ||
  (s === 'delivered' && orderStatus(o) === 'delivered') ||
  (s === 'returns' && hasReturn(o)) ||
  (s === 'fastest' && isFastest(o));

export default function OrdersPage() {
  const router = useRouter();
  const orders = useOrdersData('/orders');
  const [text, setText] = useState('');
  const [limit, setLimit] = useState(10);

  const get = (k: string, allowed?: string[]) => {
    const v = router.query[k];
    return typeof v === 'string' && (!allowed || allowed.includes(v)) ? v : '';
  };

  const q = get('q'),
    status = get('status', chips) || 'all',
    range = get('range', ['30d', '6m', 'year']),
    sort = get('sort', ['oldest', 'highest']);

  function change(key: string, value: string) {
    const query = { ...router.query };
    if (value && value !== 'all') query[key] = value;
    else delete query[key];
    void router.replace({ pathname: '/orders', query }, undefined, {
      shallow: true,
    });
    setLimit(10);
  }

  useEffect(() => {
    if (router.isReady) setText(q);
  }, [router.isReady, q]);

  useEffect(() => {
    if (!router.isReady || text === q) return;
    const timer = setTimeout(() => change('q', text), 200);
    return () => clearTimeout(timer);
  }, [text, q, router.isReady]);

  if (!orders || !router.isReady) return <PageSkeleton label="Loading orders…" />;

  const cutoff = new Date();
  if (range === '30d') cutoff.setDate(cutoff.getDate() - 30);
  else if (range === '6m') cutoff.setMonth(cutoff.getMonth() - 6);
  else if (range === 'year')
    cutoff.setMonth(0, 1), cutoff.setHours(0, 0, 0, 0);

  const filtered = orders
    .filter(
      (o) =>
        matches(o, status) &&
        (!range || o.at >= cutoff.getTime()) &&
        q
          .toLowerCase()
          .split(/\s+/)
          .every((t) =>
            (o.id + ' ' + o.items.map((i) => i.title).join(' '))
              .toLowerCase()
              .includes(t),
          ),
    )
    .sort((a, b) =>
      sort === 'oldest'
        ? a.at - b.at
        : sort === 'highest'
          ? b.total - a.total
          : b.at - a.at,
    );

  const clear = () => {
    setText('');
    setLimit(10);
    void router.replace('/orders', undefined, { shallow: true });
  };

  return (
    <Container className="cart-page orders-page">
      <h1 className="cart-title">Your orders</h1>

      <section className="cart-card">
        <div className="orders-actions">
          <input
            className="form-control"
            aria-label="Search orders"
            placeholder="Search orders"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <button
            onClick={() => {
              setText('');
              change('q', '');
            }}
          >
            Clear
          </button>
        </div>

        <div className="orders-chips">
          {chips.map((s) => (
            <button
              key={s}
              aria-pressed={status === s}
              onClick={() => change('status', s)}
            >
              {s[0].toUpperCase() + s.slice(1)} (
              {orders.filter((o) => matches(o, s)).length})
            </button>
          ))}
        </div>

        <details className="orders-filters" open>
          <summary>Date and sort</summary>
          <label>
            Date{' '}
            <select
              value={range}
              onChange={(e) => change('range', e.target.value)}
            >
              <option value="">All time</option>
              <option value="30d">Last 30 days</option>
              <option value="6m">Last 6 months</option>
              <option value="year">This year</option>
            </select>
          </label>
          <label>
            Sort{' '}
            <select
              value={sort}
              onChange={(e) => change('sort', e.target.value)}
            >
              <option value="">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest total</option>
            </select>
          </label>
        </details>

        {(q || status !== 'all' || range || sort) && (
          <button onClick={clear}>Clear filters</button>
        )}
      </section>

      <p role="status" aria-live="polite">
        Showing {Math.min(limit, filtered.length)} of {orders.length} orders
      </p>

      {!orders.length ? (
        <p>
          No orders yet. <Link href="/search" className="start-shop">Start shopping</Link>
        </p>
      ) : !filtered.length ? (
        <p>
          No orders match your filters.
        </p>
      ) : (
        filtered.slice(0, limit).map((o) => (
          <article
            key={o.id}
            className={'cart-card orders-card ' + (isFastest(o) ? 'orders-card-fast' : '')}
          >
            <div className="cart-row">
              <strong>{o.id}</strong>
              <strong>{money(o.total)}</strong>
            </div>
            <p>
              {new Date(o.at).toLocaleString('en-IN')} ·{' '}
              {o.paymentLabel || o.payment}
            </p>
            <StatusBadge status={hasReturn(o) ? 'return_requested' : orderStatus(o)} />{' '}
            {isFastest(o) && (
              <>
                <FastestBadge /> {estimatedDelivery(o)}
              </>
            )}
            <p>{o.items.reduce((n, i) => n + i.qty, 0)} items</p>
            {o.items.slice(0, 2).map((i, k) => (
              <div key={k} className="orders-item">
                {i.imageUrl && <img src={i.imageUrl} alt="" />}
                {i.title}
              </div>
            ))}
            {o.items.length > 2 && <p>+{o.items.length - 2} more</p>}
            <ProgressBar
              now={(Math.max(0, stepOf(o)) + 1) * 25}
              aria-label={'Delivery progress: ' + orderStatus(o)}
            />
            <div className="orders-actions">
              <Link href={'/orders/' + encodeURIComponent(o.id)}>
                View details
              </Link>
              <Link href={'/orders/' + encodeURIComponent(o.id) + '#tracking'}>
                Track order
              </Link>
              <Link href={'/orders/' + encodeURIComponent(o.id) + '/invoice'}>
                Invoice
              </Link>
            </div>
          </article>
        ))
      )}

      {filtered.length > limit && (
        <button onClick={() => setLimit((n) => n + 10)}>Show more orders</button>
      )}
    </Container>
  );
}