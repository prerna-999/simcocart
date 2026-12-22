import { useEffect, useRef, useState } from 'react';
import { Modal } from 'react-bootstrap';
import { money, readOrders, type Order } from '@/lib/orders';
import { canCancel, cancelReturn, getReturns, returnTimeline, type ReturnRequest } from '@/lib/returns';
import { readReturnPhotos } from '@/lib/returnPhotos';
import { ReturnStatusBadge } from '@/components/orders/OrderBadges';
import PhotoThumbs from '@/components/reviews/PhotoViewer';

export default function ReturnsCard({ order, onChange }: { order: Order; onChange: (o: Order) => void }) {
  const [target, setTarget] = useState<ReturnRequest>();
  const [, tick] = useState(0);
  const heading = useRef<HTMLHeadingElement>(null);
  const [photos, setPhotos] = useState<Record<string, string[]>>({});
  const requests = getReturns(order);
  const ids = requests.map(r => r.id).join(',');

  // localStorage is browser-only, so read it after render.
  useEffect(() => {
    setPhotos(Object.fromEntries(ids.split(',').map(id => [id, readReturnPhotos(id)])));
  }, [ids]);

  useEffect(() => {
    const timer = setInterval(() => tick(n => n + 1), 10000);
    return () => clearInterval(timer);
  }, []);

  const confirm = () => {
    if (!target) return;
    cancelReturn(order, target.id);
    const next = readOrders().find(o => o.id === order.id);
    if (next) onChange(next);
    setTarget(undefined);
  };

  return (
    <section id="returns" className="cart-card">
      <h2 ref={heading} tabIndex={-1}>Returns</h2>
      {!requests.length && <p>No return requests yet.</p>}
      {requests.map(r => (
        <article key={r.id} className="border-bottom py-3">
          <h3 className="h6">{r.title} · Qty {r.qty}</h3>
          <ReturnStatusBadge request={r} />
          <p>
            {r.resolution === 'replacement' ? 'Replacement' : `Refund ${money(r.refundAmount)}`}
            {r.refundLabel && ` · ${r.refundLabel}`}
          </p>
          <ol className="orders-timeline">
            {returnTimeline(r).map(e => (
              <li key={e.label} className={'orders-' + e.state} aria-current={e.state === 'current' ? 'step' : undefined}>
                <strong>{e.label}</strong>
                <div>{e.at !== undefined ? new Date(e.at).toLocaleString('en-IN') : e.state === 'cancelled' ? 'Cancelled' : e.note || 'Pending'}</div>
              </li>
            ))}
          </ol>
          <PhotoThumbs photos={photos[r.id] ?? []} />
          {canCancel(r) && <button type="button" className="btn btn-outline-danger mt-2" onClick={() => setTarget(r)}>Cancel request<span className="visually-hidden"> for {r.title}</span></button>}
        </article>
      ))}
      <Modal show={!!target} onHide={() => setTarget(undefined)} onExited={() => heading.current?.focus()} centered aria-labelledby="cancel-title">
        <Modal.Header closeButton><Modal.Title id="cancel-title">Cancel this request?</Modal.Title></Modal.Header>
        <Modal.Body>{target?.title}</Modal.Body>
        <Modal.Footer>
          <button type="button" className="btn btn-light" onClick={() => setTarget(undefined)}>Keep request</button>
          <button type="button" className="btn btn-danger" onClick={confirm}>Cancel request</button>
        </Modal.Footer>
      </Modal>
    </section>
  );
}
