export function safeNext(value: unknown): string | undefined {
  return typeof value === 'string' && /^\/(?!\/)/.test(value) && !/[:\\\s\x00-\x1f]/.test(value) && !/%(?:2f|5c|0[ad])/i.test(value) ? value : undefined;
}
