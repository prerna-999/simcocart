// Demo store. Replace with API calls when the backend is ready.
import { money, readOrders, saveOrder, stepOf, STEP_MS, type Item, type Order } from '@/lib/orders';

export type ReturnType = 'return' | 'replacement';
export type ReturnReasonCode =
  | 'damaged'
  | 'defective'
  | 'wrong_item'
  | 'not_as_described'
  | 'size_fit'
  | 'quality'
  | 'no_longer_needed'
  | 'other';
export type Resolution = 'refund' | 'replacement';
export type RefundMethod = 'original' | 'bank' | 'store_credit';
type Window = 'express' | 'standard';

// Policy constants: mirror /refund-policy and /returns-replacements. Change them here only.
export const RETURN_WINDOWS = { express: 48 * 3600_000, standard: 14 * 86400_000 };
export const POLICY_NOTES = {
  approved: 'Pickup partner will contact you to confirm a slot',
  inspection: 'Inspection takes about 2–3 business days after we receive it',
  refund:
    'Refund is initiated within 3–5 business days of approval; your bank may take 5–7 more days',
  replacement: 'Dispatched within 2–3 business days after pickup',
};

const reason = (
  code: ReturnReasonCode,
  label: string,
  window: Window = 'standard',
  replacementAllowed = false,
) => ({
  code,
  label,
  window,
  photoRequired: window === 'express',
  replacementAllowed,
  helper: window === 'express' ? 'Free pickup. Photos required.' : undefined,
});
// The spec does not allow replacement for 'quality' or 'other'.
export const RETURN_REASONS = [
  reason('damaged', 'Damaged item', 'express', true),
  reason('defective', 'Defective item', 'express', true),
  reason('wrong_item', 'Wrong item', 'express', true),
  reason('not_as_described', 'Not as described', 'standard', true),
  reason('size_fit', 'Size or fit', 'standard', true),
  reason('quality', 'Quality'),
  reason('no_longer_needed', 'No longer needed'),
  reason('other', 'Other'),
];
const findReason = (code?: ReturnReasonCode) => RETURN_REASONS.find((r) => r.code === code);

export type Pickup = {
  name: string;
  phone: string;
  line: string;
  city: string;
  pincode: string;
  preferred?: string;
};
export type ReturnRequest = {
  id: string;
  orderId: string;
  at: number;
  type: ReturnType;
  itemIndex: number;
  slug: string;
  title: string;
  options: string;
  qty: number;
  reason: ReturnReasonCode;
  comment?: string;
  photoCount: number;
  resolution: Resolution;
  refundMethod?: RefundMethod;
  refundLabel?: string;
  refundAmount: number;
  pickup: Pickup;
  cancelledAt?: number;
  legacy?: boolean;
};

// Simulated delivery time. The real value comes from the courier.
export const deliveredAt = (o: Order) => (stepOf(o) >= 3 ? o.at + 3 * STEP_MS(o) : undefined);

export function getReturns(o: Order): ReturnRequest[] {
  const list = o.returns ?? [];
  const item = o.items[0];
  if (!o.returnReason || !item) return list;
  const codes: Record<string, ReturnReasonCode> = {
    'Damaged item': 'damaged',
    'Wrong item': 'wrong_item',
    'No longer needed': 'no_longer_needed',
  };
  return [
    ...list,
    {
      id: 'LEGACY-' + o.id,
      orderId: o.id,
      legacy: true,
      at: deliveredAt(o) ?? o.at,
      type: 'return',
      itemIndex: 0,
      slug: item.slug,
      title: item.title,
      options: item.options,
      qty: item.qty,
      reason: codes[o.returnReason] ?? 'other',
      photoCount: 0,
      resolution: 'refund',
      refundAmount: item.price * item.qty,
      pickup: { ...o.address },
    },
  ];
}
export const hasReturn = (o: Order) => getReturns(o).some((r) => !r.cancelledAt);

export const remainingQty = (o: Order, itemIndex: number) =>
  Math.max(
    0,
    getReturns(o)
      .filter((r) => !r.cancelledAt && r.itemIndex === itemIndex)
      .reduce((left, r) => left - r.qty, o.items[itemIndex]?.qty ?? 0),
  );

export function eligibility(
  o: Order,
  item: Item,
  reasonCode?: ReturnReasonCode,
): { eligible: boolean; reason?: string; closesAt?: number; window: Window } {
  const window = findReason(reasonCode)?.window ?? 'standard';
  const no = (why: string, closesAt?: number) => ({
    eligible: false,
    reason: why,
    closesAt,
    window,
  });
  const delivered = deliveredAt(o);
  if (item.returnable === false) return no('This item is not returnable');
  if (delivered === undefined) return no('Returns open after delivery');
  if (remainingQty(o, o.items.indexOf(item)) === 0) return no('Return already requested');
  const closesAt = delivered + RETURN_WINDOWS[window];
  if (Date.now() > closesAt)
    return no(
      'Return window closed on ' +
        new Date(closesAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      closesAt,
    );
  return { eligible: true, closesAt, window };
}

// Estimated refund, computed in paise. Delivery charge is NOT refunded in this demo.
export function refundEstimate(o: Order, item: Item, qty: number): number {
  const line = Math.round(item.price * 100) * qty;
  const all = o.items.reduce((sum, i) => sum + Math.round(i.price * 100) * i.qty, 0);
  const discount = Math.round((o.pricing?.couponDiscount ?? o.couponDiscount ?? 0) * 100);
  const share = all ? Math.ceil((discount * line) / all) : 0;
  return Math.max(0, line - share) / 100;
}

// Replace with a real stock check.
export const isReplacementAvailable = (item: Item): boolean => Boolean(item);

// Simulated at demo speed. Replace with backend/courier events when the API is ready.
export const RETURN_STEP_MS = 60000;
export const returnStep = (r: ReturnRequest, now = Date.now()) =>
  Math.max(0, Math.min(3, Math.floor((now - r.at) / RETURN_STEP_MS)));
export const RETURN_STEPS = ['Requested', 'Approved', 'Picked up', 'Refunded'];
export const REPLACEMENT_STEPS = ['Requested', 'Approved', 'Picked up', 'Replacement shipped'];
export type ReturnEvent = {
  label: string;
  state: 'done' | 'current' | 'pending' | 'cancelled';
  at?: number;
  note?: string;
};

export function returnTimeline(r: ReturnRequest): ReturnEvent[] {
  const step = returnStep(r, r.cancelledAt ?? Date.now());
  const last = r.resolution === 'replacement' ? POLICY_NOTES.replacement : POLICY_NOTES.refund;
  const notes = [undefined, POLICY_NOTES.approved, POLICY_NOTES.inspection, last];
  const events = (r.resolution === 'replacement' ? REPLACEMENT_STEPS : RETURN_STEPS).map(
    (label, i): ReturnEvent => ({
      label,
      note: notes[i],
      at: i <= step ? r.at + i * RETURN_STEP_MS : undefined,
      state: r.cancelledAt
        ? i <= step
          ? 'done'
          : 'cancelled'
        : i < step
          ? 'done'
          : i === step
            ? 'current'
            : 'pending',
    }),
  );
  if (r.cancelledAt)
    events.push({ label: 'Request cancelled', state: 'cancelled', at: r.cancelledAt });
  return events;
}

export const canCancel = (r: ReturnRequest) => !r.cancelledAt && !r.legacy && returnStep(r) < 2;

export type BankDetails = { holder: string; account: string; confirm: string; ifsc: string };
export type ReturnInput = {
  itemIndex: number;
  qty: number;
  reason?: ReturnReasonCode;
  comment: string;
  photoCount: number;
  resolution?: Resolution;
  refundMethod?: 'bank' | 'store_credit';
  bank?: BankDetails;
  pickup?: Pickup;
  terms: boolean;
};
export type ReturnErrors = Partial<
  Record<
    | 'item'
    | 'qty'
    | 'reason'
    | 'comment'
    | 'photos'
    | 'resolution'
    | 'pickup'
    | 'refundMethod'
    | 'bank'
    | 'terms',
    string
  >
>;
const isCod = (o: Order) => o.payment === 'Cash on Delivery';

export function validateReturn(o: Order, v: ReturnInput): ReturnErrors {
  const errors: ReturnErrors = {};
  const item = o.items[v.itemIndex];
  const why = findReason(v.reason);
  const comment = v.comment.trim();
  if (!item) return { item: 'Select an item' };
  const check = eligibility(o, item, v.reason);
  if (!check.eligible) errors.item = check.reason;
  if (!Number.isInteger(v.qty) || v.qty < 1 || v.qty > remainingQty(o, v.itemIndex))
    errors.qty = 'Choose a valid quantity';
  if (!why) errors.reason = 'Select a reason';
  if (v.reason === 'other' && comment.length < 10)
    errors.comment = 'Tell us more (at least 10 characters)';
  if (comment.length > 500) errors.comment = 'Keep the comment within 500 characters';
  if (why?.photoRequired && v.photoCount < 1) errors.photos = 'Add at least one photo';
  if (v.photoCount > 4) errors.photos = 'Add up to 4 photos';
  if (
    !v.resolution ||
    (v.resolution === 'replacement' && !(why?.replacementAllowed && isReplacementAvailable(item)))
  )
    errors.resolution = 'Select refund or replacement';
  if (!v.pickup?.line || !v.pickup.pincode) errors.pickup = 'Select a pickup address';
  if (v.resolution === 'refund' && isCod(o)) {
    if (!v.refundMethod) errors.refundMethod = 'Choose bank transfer or store credit';
    const b = v.bank;
    if (
      v.refundMethod === 'bank' &&
      (!b ||
        !b.holder.trim() ||
        !/^\d{9,18}$/.test(b.account) ||
        b.account !== b.confirm ||
        !/^[A-Z]{4}0[A-Z0-9]{6}$/i.test(b.ifsc))
    )
      errors.bank = 'Check the account holder, matching account numbers and IFSC';
  }
  if (!v.terms) errors.terms = 'Accept the policies to continue';
  return errors;
}

// Only the masked label is stored, never the bank or UPI details.
export function createReturn(
  order: Order,
  v: ReturnInput,
): { request: ReturnRequest } | { errors: ReturnErrors } {
  const o = readOrders().find((x) => x.id === order.id) ?? order;
  const errors = validateReturn(o, v);
  const item = o.items[v.itemIndex];
  if (Object.keys(errors).length || !item || !v.reason || !v.resolution || !v.pickup)
    return { errors };
  const refund = v.resolution === 'refund';
  const method: RefundMethod | undefined = !refund
    ? undefined
    : isCod(o)
      ? v.refundMethod
      : 'original';
  const request: ReturnRequest = {
    id: 'RET' + Date.now() + v.itemIndex,
    orderId: o.id,
    at: Date.now(),
    type: refund ? 'return' : 'replacement',
    itemIndex: v.itemIndex,
    slug: item.slug,
    title: item.title,
    options: item.options,
    qty: v.qty,
    reason: v.reason,
    comment: v.comment.trim() || undefined,
    photoCount: v.photoCount,
    resolution: v.resolution,
    refundMethod: method,
    refundLabel:
      method === 'bank'
        ? 'Bank •••• ' + v.bank?.account.slice(-4)
        : method === 'store_credit'
          ? 'Store credit'
          : method
            ? `Original payment (${o.paymentLabel ?? o.payment})`
            : undefined,
    refundAmount: refund ? refundEstimate(o, item, v.qty) : 0,
    pickup: v.pickup,
  };
  saveOrder({ ...o, returns: [...(o.returns ?? []), request] });
  return { request };
}

export function cancelReturn(order: Order, requestId: string) {
  const o = readOrders().find((x) => x.id === order.id) ?? order;
  saveOrder({
    ...o,
    returns: o.returns?.map((r) =>
      r.id === requestId && canCancel(r) ? { ...r, cancelledAt: Date.now() } : r,
    ),
  });
}

export const estimateLabel = (amount: number) => `Estimated refund ${money(amount)}`;
