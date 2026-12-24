// DEMO ONLY. Replace sendOtp/verifyOtp with backend calls. Rate limits, expiry and attempt limits MUST be enforced on the server.
export const OTP_MOBILE_KEY = 'sc-otp-mobile';
export const OTP_NAME_KEY = 'sc-otp-name';
export const REMEMBER_MOBILE_KEY = 'sc-remember-mobile';

export const OTP_LENGTH = 6;
export const RESEND_SECONDS = 30;
export const OTP_TTL_MS = 5 * 60_000;
export const MAX_ATTEMPTS = 5;
export const ATTEMPT_LOCK_MS = 60_000;
export const MAX_RESENDS = 3;
export const RESEND_LOCK_MS = 5 * 60_000;

export type OtpErrorCode = 'invalid' | 'expired' | 'too_many_attempts' | 'resend_limit' | 'network';
const MESSAGES: Record<OtpErrorCode, string> = {
  invalid: 'That code is incorrect.',
  expired: 'This OTP has expired. Request a new one.',
  too_many_attempts: 'Too many wrong attempts. Please wait and try again.',
  resend_limit: 'Too many OTP requests. Try again in a few minutes.',
  network: 'Could not send OTP. Check your connection and try again.',
};
export class OtpError extends Error {
  constructor(
    public code: OtpErrorCode,
    public retryAfterMs?: number,
  ) {
    super(MESSAGES[code]);
    this.name = 'OtpError';
  }
}

const KEYS = {
  mobile: 'sc-otp-for',
  sentAt: 'sc-otp-sent-at',
  resendAvailableAt: 'sc-otp-resend-at',
  resendCount: 'sc-otp-resend-count',
  attempts: 'sc-otp-attempts',
  lockedUntil: 'sc-otp-locked-until',
};
type NumberKey = Exclude<keyof typeof KEYS, 'mobile'>;
export type OtpState = Record<NumberKey, number>;

// Storage can be unavailable (SSR, private mode), so every access is guarded.
function read(key: string): string {
  try {
    return sessionStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}
function write(key: string, value: string | number) {
  try {
    sessionStorage.setItem(key, String(value));
  } catch {
    /* demo only */
  }
}
const num = (key: NumberKey) => Number(read(KEYS[key])) || 0;

export const readOtpState = (): OtpState => ({
  sentAt: num('sentAt'),
  resendAvailableAt: num('resendAvailableAt'),
  resendCount: num('resendCount'),
  attempts: num('attempts'),
  lockedUntil: num('lockedUntil'),
});
export function clearOtpState() {
  try {
    Object.values(KEYS).forEach((key) => sessionStorage.removeItem(key));
  } catch {
    /* demo only */
  }
}

export async function sendOtp(mobile: string): Promise<void> {
  const now = Date.now();
  const state = readOtpState();
  const resend = read(KEYS.mobile) === mobile && state.sentAt > 0;
  const unlockAt = state.sentAt + RESEND_LOCK_MS;
  if (resend && state.resendCount >= MAX_RESENDS && now < unlockAt)
    throw new OtpError('resend_limit', unlockAt - now);
  write(KEYS.mobile, mobile);
  write(KEYS.sentAt, now);
  write(KEYS.resendAvailableAt, now + RESEND_SECONDS * 1000);
  write(KEYS.resendCount, resend && state.resendCount < MAX_RESENDS ? state.resendCount + 1 : 0);
  write(KEYS.attempts, 0);
  if (!resend) write(KEYS.lockedUntil, 0);
  console.info(`Demo OTP for +91 ${mobile}: 123456`);
}

export async function verifyOtp(mobile: string, otp: string): Promise<void> {
  const now = Date.now();
  const state = readOtpState();
  if (now < state.lockedUntil) throw new OtpError('too_many_attempts', state.lockedUntil - now);
  if (now - state.sentAt > OTP_TTL_MS) throw new OtpError('expired');
  if (mobile && otp === '123456') return clearOtpState();
  const attempts = state.attempts + 1;
  if (attempts >= MAX_ATTEMPTS) {
    write(KEYS.attempts, 0);
    write(KEYS.lockedUntil, now + ATTEMPT_LOCK_MS);
    throw new OtpError('too_many_attempts', ATTEMPT_LOCK_MS);
  }
  write(KEYS.attempts, attempts);
  throw new OtpError('invalid');
}

export const maskMobile = (mobile: string) => mobile.slice(0, 2) + '••••' + mobile.slice(-4);
export const isValidMobile = (value: string) => /^[6-9]\d{9}$/.test(value);
export const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
export function formatCountdown(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return seconds > 60
    ? `${Math.ceil(seconds / 60)} min`
    : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
