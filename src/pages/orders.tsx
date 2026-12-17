import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Container, Form, ProgressBar } from 'react-bootstrap';
import { money, readOrders, saveOrder, stepOf, STEPS, type Order } from '@/lib/orders';

function invoice(o: Order) {
  const gst = o.total - o.total / 1.18;
  const text = [
    'SIMCOCART - SAMPLE INVOICE (not a valid tax invoice)', 'Order: ' + o.id,
    'Date: ' + new Date(o.at).toLocaleDateString('en-IN'),
    'Bill to: ' + Object.values(o.address).join(', '), '',
    ...o.items.map(i => `${i.title} x ${i.qty} = Rs. ${i.price * i.qty}`), '',
    'Taxable value: Rs. ' + (o.total - gst).toFixed(2),
    'GST included (assumed 18%): Rs. ' + gst.toFixed(2), 'Total: Rs. ' + o.total,
  ].join('\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' }));
  link.download = 'invoice-' + o.id + '.txt';
  link.click();
  URL.revokeObjectURL(link.href);
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>();
  useEffect(() => {
    const sync = () => setOrders(readOrders());
    sync();
    const timer = setInterval(sync, 5000);
    return () => clearInterval(timer);
  }, []);

  const update = (order: Order) => { saveOrder(order); setOrders(readOrders()); };
  const submit = (event: FormEvent<HTMLFormElement>, apply: (data: FormData) => Order) => {
    event.preventDefault();
    update(apply(new FormData(event.currentTarget)));
  };

  if (!orders) return null;
  return (
    <Container className="py-4">
      <h1 className="cart-title">Your orders</h1>
      {!orders.length && <p>No orders yet. <Link href="/search">Start shopping</Link></p>}
      {orders.map(order => {
        const step = stepOf(order);
        return (
          <article className="cart-card p-3 p-md-4 mb-3 text-break" key={order.id}>
            <div className="d-flex flex-wrap justify-content-between gap-2">
              <strong>{order.id}</strong><span>{money(order.total)}, {order.payment}</span>
            </div>
            <p className="mt-2 mb-1" role="status">{STEPS[step]} ({order.fast ? 'Fastest' : 'Standard'} delivery, demo tracking)</p>
            <ProgressBar now={(step + 1) * 25} aria-label={'Delivery progress: ' + STEPS[step]} />
            {order.items.map((item, index) => (
              <div className="border-top mt-3 pt-3" key={item.slug + item.options}>
                <Link href={'/product/' + item.slug}>{item.title}</Link> × {item.qty}
                {item.review ? <div>Your review: {item.review.rating}★ {item.review.text}</div> : step === 3 && (
                  <Form className="d-flex flex-wrap gap-2 mt-2" onSubmit={e => submit(e, data => ({ ...order,
                    items: order.items.map((it, i) => i === index ? { ...it, review: { rating: Number(data.get('rating')), text: String(data.get('text')) } } : it) }))}>
                    <Form.Select name="rating" className="w-auto" aria-label="Rating">
                      {[5, 4, 3, 2, 1].map(n => <option key={n} value={n}>{n}★</option>)}
                    </Form.Select>
                    <Form.Control name="text" placeholder="Write a review" aria-label="Review" className="flex-grow-1 w-auto" />
                    <button className="btn btn-outline-secondary">Save review</button>
                  </Form>
                )}
              </div>
            ))}
            <button type="button" className="btn btn-outline-secondary mt-3" onClick={() => invoice(order)}>Download invoice</button>
            {order.returnReason ? <p className="mt-3 mb-0">Return requested: {order.returnReason}. Refund pending.</p> : step === 3 && (
              <Form className="d-flex flex-wrap gap-2 mt-3" onSubmit={e => submit(e, data => ({ ...order, returnReason: String(data.get('reason')) }))}>
                <Form.Select name="reason" required className="w-auto mw-100" aria-label="Return reason">
                  <option value="">Return reason</option>
                  <option>Damaged item</option><option>Wrong item</option><option>No longer needed</option>
                </Form.Select>
                <button className="btn btn-outline-danger">Request return</button>
              </Form>
            )}
          </article>
        );
      })}
    </Container>
  );
}
