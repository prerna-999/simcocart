import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { readUserName } from '@/lib/Header';
import { readOrders, type Order } from '@/lib/orders';

export function useOrdersData(path: string) {
  const router = useRouter();
  const [orders, setOrders] = useState<Order[]>();

  useEffect(() => {
    if (!router.isReady) return;

    if (!readUserName()) {
      setOrders(undefined);
      void router.replace('/profile?next=' + encodeURIComponent(path));
      return;
    }

    const sync = () => setOrders(readOrders());
    sync();
    const timer = setInterval(sync, 5000);

    return () => clearInterval(timer);
  }, [router.isReady, path]);

  return orders;
}