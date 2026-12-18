import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Col, Row } from 'react-bootstrap';
import { useAddresses } from '@/components/hooks/useAddresses';
import { useCartCount } from '@/components/hooks/useHeaderState';
import { useWishlist } from '@/components/hooks/useWishlist';
import { readOrders } from '@/lib/orders';
import { tabHref } from '@/lib/tabs';

export default function Overview() {
  const [orderCount, setOrderCount] = useState<number>();
  const addresses = useAddresses();
  const wishlist = useWishlist();
  const cartCount = useCartCount();

  useEffect(() => { setOrderCount(readOrders().length); }, []);

  // undefined = not read from storage yet; show a dash instead of a wrong 0.
  const cards: { label: string; count: number | undefined; href: string }[] = [
    { label: 'Orders', count: orderCount, href: tabHref('orders') },
    { label: 'Saved addresses', count: addresses?.length, href: tabHref('addresses') },
    { label: 'Wishlist items', count: wishlist.length, href: tabHref('wishlist') },
    { label: 'Cart items', count: cartCount, href: '/cart' },
  ];

  return (
    <section aria-labelledby="overview-heading">
      <h2 id="overview-heading" className="account-heading">Overview</h2>
      <Row xs={1} sm={2} className="g-3">
        {cards.map(card => (
          <Col key={card.label}>
            <Link href={card.href} className="cart-card account-stat">
              <span className="account-stat-count">{card.count ?? '–'}</span>
              <span>{card.label}</span>
            </Link>
          </Col>
        ))}
      </Row>
    </section>
  );
}
