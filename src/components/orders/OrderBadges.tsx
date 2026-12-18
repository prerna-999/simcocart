import { Zap } from 'lucide-react';
import { STATUS_LABELS, type OrderStatus } from '@/lib/orders';

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className="orders-badge">{STATUS_LABELS[status]}</span>;
}

export function FastestBadge() {
  return (
    <span className="orders-badge orders-fast">
      <Zap size={15} aria-hidden="true" /> Fastest delivery
    </span>
  );
}