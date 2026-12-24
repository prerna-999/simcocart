// Razorpay Checkout (frontend). Card/UPI details are typed inside Razorpay's popup, never in our own form.
import type { PaymentProvider, PaymentResult } from '@/lib/payment';

export const RAZORPAY_KEY = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() ?? ''; // public Key ID only, never the Key Secret
const ORDER_URL = process.env.NEXT_PUBLIC_RAZORPAY_ORDER_URL?.trim();
const VERIFY_URL = process.env.NEXT_PUBLIC_RAZORPAY_VERIFY_URL?.trim();
const SCRIPT = 'https://checkout.razorpay.com/v1/checkout.js';

type Success = {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_signature?: string;
};
type RazorpayWindow = Window & {
  Razorpay?: new (options: Record<string, unknown>) => { open(): void };
};

function loadScript() {
  if ((window as RazorpayWindow).Razorpay) return Promise.resolve();
  return new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = SCRIPT;
    script.onload = () => resolve();
    script.onerror = () => {
      script.remove();
      reject(new Error('Could not load Razorpay.'));
    };
    document.body.appendChild(script);
  });
}

async function post(url: string, body: unknown) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error('Payment server error. Please try again.');
  return response.json();
}

export const razorpayProvider: PaymentProvider = {
  async pay({ orderId, amount, method }) {
    // Without the two APIs only test keys are allowed.
    if (!RAZORPAY_KEY || (!RAZORPAY_KEY.startsWith('rzp_test_') && !(ORDER_URL && VERIFY_URL)))
      return { ok: false, reason: 'Online payment is not set up yet.' };
    await loadScript();
    const paise = Math.round(amount * 100);
    // Order API: receives { receipt, amount, currency } and returns { id }. The server must calculate the real amount itself.
    const order = ORDER_URL
      ? await post(ORDER_URL, { receipt: orderId, amount: paise, currency: 'INR' })
      : undefined;

    return new Promise<PaymentResult>((resolve) => {
      const Razorpay = (window as RazorpayWindow).Razorpay!;
      new Razorpay({
        key: RAZORPAY_KEY,
        amount: paise,
        currency: 'INR',
        name: 'Simcocart',
        description: 'Order ' + orderId,
        order_id: order?.id,
        prefill: { method },
        theme: { color: '#5293F7' },
        modal: { ondismiss: () => resolve({ ok: false, reason: 'Payment cancelled.' }) },
        handler: async (result: Success) => {
          try {
            // Verify API: checks the signature on the server and returns { verified: true }.
            if (VERIFY_URL && !(await post(VERIFY_URL, result)).verified) throw new Error();
            resolve({ ok: true, reference: result.razorpay_payment_id });
          } catch {
            resolve({
              ok: false,
              reason: 'Payment could not be verified. Payment ID: ' + result.razorpay_payment_id,
            });
          }
        },
      }).open();
    });
  },
};
