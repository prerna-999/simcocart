import { razorpayProvider } from '@/lib/razorpay';

export type PaymentMethod = 'upi' | 'card' | 'wallet' | 'cod';
export type PaymentDetails = {
  upi?: string;
  number?: string;
  name?: string;
  expiry?: string;
  cvv?: string;
  wallet?: string;
};
export type PaymentInput = {
  orderId: string;
  amount: number;
  method: PaymentMethod;
  details: PaymentDetails;
};
export type PaymentResult = { ok: true; reference: string } | { ok: false; reason: string };
export interface PaymentProvider {
  pay(input: PaymentInput): Promise<PaymentResult>;
}
export const validateUpiId = (v: string) =>
  v.length >= 2 && v.length <= 256 && /^[\w.-]+@[\w.-]+$/.test(v);
export function validateCardNumber(v: string) {
  const n = v.replace(/\s/g, '');
  return (
    /^\d{13,19}$/.test(n) &&
    [...n].reverse().reduce((sum, digit, i) => {
      const x = Number(digit) * (i % 2 ? 2 : 1);
      return sum + (x > 9 ? x - 9 : x);
    }, 0) %
      10 ===
      0
  );
}
export function validateExpiry(v: string) {
  if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(v)) return false;
  const [m, y] = v.split('/').map(Number);
  return new Date(2000 + y, m, 1) > new Date();
}
export const validateCvv = (v: string, amex = false) => (amex ? /^\d{4}$/ : /^\d{3}$/).test(v);
export const validateCardName = (v: string) => !!v.trim();
export const isPrepaid = (method: string) =>
  ['upi', 'card', 'wallet'].includes(method.toLowerCase());
export const paymentProvider: PaymentProvider = razorpayProvider;
