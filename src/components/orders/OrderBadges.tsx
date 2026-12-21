import { returnStep, returnTimeline, type ReturnRequest } from '@/lib/returns';
import { Zap } from 'lucide-react';
import { STATUS_LABELS, type OrderStatus } from '@/lib/orders';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={'orders-badge orders-badge-' + (status === 'delivered' ? 'success' : status === 'return_requested' ? 'warning' : 'info')}>{STATUS_LABELS[status]}</span>;
}

export function FastestBadge() {
  return (
    <span className="orders-badge orders-fast">
      <Zap size={15} aria-hidden="true" /> Fastest delivery
    </span>
  );
}

export function ReturnStatusBadge({ request }: { request: ReturnRequest }) {
  const label = request.cancelledAt ? 'Cancelled' : returnTimeline(request)[returnStep(request)]?.label;
  return <span className={'orders-badge orders-badge-' + (request.cancelledAt ? 'warning' : returnStep(request) === 3 ? 'success' : 'info')}>{label}</span>;
}
