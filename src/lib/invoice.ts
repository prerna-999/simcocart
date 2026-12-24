import { orderHash, type Order } from './orders';
import { DEFAULT_GST_RATE } from './pricing';
// DEMO: replace with verified seller billing information.
export const SELLER_BILLING = {
  name: 'Simcocart (demo)',
  address: 'Not configured',
  state: 'Punjab',
  stateCode: '03',
  gstin: 'Not configured',
  email: 'Not configured',
  phone: 'Not configured',
  deliveryHsn: '',
};

const paise = (n: number) => Math.round(n * 100);

export function invoiceNumber(o: Order) {
  const d = new Date(o.at);
  const y = d.getMonth() < 3 ? d.getFullYear() - 1 : d.getFullYear();
  return (
    o.invoiceNo ||
    `SC/${y}-${String(y + 1).slice(-2)}/${String(orderHash(o.id) % 1000000).padStart(6, '0')}`
  );
}

const small = [
  'Zero',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function words(n: number): string {
  if (n < 20) return small[n];
  if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + words(n % 10) : '');
  for (const [size, label] of [
    [10000000, 'Crore'],
    [100000, 'Lakh'],
    [1000, 'Thousand'],
    [100, 'Hundred'],
  ] as const) {
    if (n >= size)
      return words(Math.floor(n / size)) + ' ' + label + (n % size ? ' ' + words(n % size) : '');
  }
  return '';
}

export function amountInWords(n: number) {
  const p = paise(n);
  return (
    'Rupees ' +
    words(Math.floor(p / 100)) +
    (p % 100 ? ' and ' + words(p % 100) + ' Paise' : '') +
    ' Only'
  );
}

export function buildInvoice(order: Order, buyerState?: string) {
  const subtotal = paise(
    order.pricing?.subtotal ?? order.items.reduce((s, i) => s + i.price * i.qty, 0),
  );
  const discount = paise(order.pricing?.couponDiscount ?? order.couponDiscount ?? 0);
  const delivery = paise(
    order.pricing?.deliveryCharge ??
      order.deliveryCharge ??
      Math.max(0, order.total - subtotal / 100 + discount / 100),
  );

  // Split the discount across items in proportion to their gross value.
  const gross = order.items.map((i) => paise(i.price * i.qty));
  const sum = gross.reduce((a, b) => a + b, 0);
  const shares = gross.map((g) => (sum ? (discount * g) / sum : 0));
  const alloc = shares.map(Math.floor);
  let remaining = discount - alloc.reduce((a, b) => a + b, 0);
  const ranked = shares.map((v, i) => ({ i, r: v - alloc[i] })).sort((a, b) => b.r - a.r);
  for (const r of ranked) {
    if (remaining <= 0) break;
    alloc[r.i]++;
    remaining--;
  }

  // Unknown place of supply uses IGST for this demo.
  const intra = buyerState?.toLowerCase() === SELLER_BILLING.state.toLowerCase();

  function line(
    title: string,
    hsn: string | undefined,
    qty: number,
    unit: number,
    total: number,
    rate: number,
  ) {
    const taxable = Math.round((total * 100) / (100 + rate));
    const tax = total - taxable;
    const cgst = intra ? Math.floor(tax / 2) : 0;
    return {
      title,
      hsn,
      qty,
      unit,
      total,
      rate,
      taxable,
      tax,
      cgst,
      sgst: intra ? tax - cgst : 0,
      igst: intra ? 0 : tax,
    };
  }

  const lines = order.items.map((i, k) =>
    line(
      i.title + (i.options ? ' · ' + i.options : ''),
      i.hsn,
      i.qty,
      paise(i.price),
      gross[k] - alloc[k],
      i.gstRate ?? DEFAULT_GST_RATE,
    ),
  );
  lines.push(
    line(
      'Delivery charges',
      SELLER_BILLING.deliveryHsn || undefined,
      1,
      delivery,
      delivery,
      DEFAULT_GST_RATE,
    ),
  );

  const taxSummary = Array.from(new Set(lines.map((l) => l.rate))).map((rate) =>
    lines
      .filter((l) => l.rate === rate)
      .reduce(
        (a, l) => ({
          rate,
          taxable: a.taxable + l.taxable,
          cgst: a.cgst + l.cgst,
          sgst: a.sgst + l.sgst,
          igst: a.igst + l.igst,
          tax: a.tax + l.tax,
        }),
        { rate, taxable: 0, cgst: 0, sgst: 0, igst: 0, tax: 0 },
      ),
  );

  const total = paise(order.total);
  const roundOff = total - lines.reduce((s, l) => s + l.total, 0);

  return {
    invoiceNo: invoiceNumber(order),
    invoiceDate: order.at,
    order,
    seller: SELLER_BILLING,
    buyer: order.address,
    placeOfSupply: buyerState || order.address.city,
    lines,
    taxSummary,
    subtotal,
    discount,
    delivery,
    total,
    roundOff,
    amountInWords: amountInWords(order.total),
  };
}

export type InvoiceData = ReturnType<typeof buildInvoice>;
