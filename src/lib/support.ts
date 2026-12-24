export const CATEGORIES = [
  ['Delivery Queries', 'Delays, address changes and courier issues.'],
  ['Return, Exchange & Cancellations', 'Start a return or exchange, or cancel an order.'],
  ['Payment & Refund', 'Payment failed, money deducted or refund status.'],
  ['Product Support', 'Size, fit, quality or a damaged or wrong product.'],
  ['Order Status / Tracking', 'Where is my order? Tracking not updating.'],
  ['Account & Login', 'Login, OTP or profile problems.'],
  ['Coupon / Offer Issues', 'A coupon or offer did not apply.'],
  ['Something Else', 'Anything else we can help you with.'],
] as const;

export interface Query {
  id: string;
  name: string;
  email: string;
  mobile: string;
  orderId: string;
  category: string;
  subject: string;
  message: string;
  files: string[];
  status: 'Open' | 'Closed';
  at: string;
}

const KEY = 'simcocart_queries';

export function readQueries(): Query[] {
  try {
    const list = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function addQuery(data: Omit<Query, 'id' | 'status' | 'at'>) {
  const now = new Date();
  const query: Query = {
    ...data,
    id: `SC-${now.getFullYear()}-${String(now.getTime()).slice(-6)}`,
    status: 'Open',
    at: now.toISOString(),
  };
  localStorage.setItem(KEY, JSON.stringify([query, ...readQueries()]));
  return query;
}
