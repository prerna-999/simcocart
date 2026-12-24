const MAX_LENGTH = 500;

export function safeNext(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length > MAX_LENGTH) return undefined;
  if (
    !/^\/(?!\/)/.test(value) ||
    /[:\\\s\x00-\x1f\x7f]/.test(value) ||
    /%(?:2f|5c|0[ad])/i.test(value)
  )
    return undefined;

  // Resolve "." and ".." first, so they cannot hide a blocked path.
  const path = new URL(value, 'http://local').pathname;
  if (path.startsWith('//') || /^\/(?:_next|api|verify-otp)(?:\/|$)/.test(path)) return undefined;
  if (/^\/profile(?:\/|$)/.test(path) && value.includes('next=')) return undefined;

  return value;
}

export function loginHref(returnTo?: string): string {
  const next = safeNext(returnTo);
  if (!next || /^\/profile\/?(?:[?#]|$)/.test(next)) return '/profile';
  return '/profile?next=' + encodeURIComponent(next);
}

export function accountHref(href: string, loggedIn: boolean, loginLink: string): string {
  return !loggedIn && href === '/profile' ? loginLink : href;
}
