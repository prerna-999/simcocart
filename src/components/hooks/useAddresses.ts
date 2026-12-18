import { useEffect, useState } from 'react';
import { ADDRESSES_EVENT, readAddresses, type Address } from '@/lib/addresses';

// Returns undefined until mounted (localStorage is browser-only), then the saved addresses.
export function useAddresses(): Address[] | undefined {
  const [addresses, setAddresses] = useState<Address[]>();
  useEffect(() => {
    const sync = () => setAddresses(readAddresses());
    sync();
    window.addEventListener(ADDRESSES_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ADDRESSES_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);
  return addresses;
}
