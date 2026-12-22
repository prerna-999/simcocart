import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { loginHref } from '@/lib/redirect';

// Starts as '/profile' so the server and first client render match.
export function useLoginHref(hash?: string): string {
  const { asPath } = useRouter();
  const [href, setHref] = useState('/profile');

  useEffect(() => {
    setHref(loginHref(hash ? asPath.split('#')[0] + hash : asPath));
  }, [asPath, hash]);

  return href;
}
