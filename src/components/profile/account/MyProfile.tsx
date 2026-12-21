import { useEffect, useState } from 'react';
import { Col, Row } from 'react-bootstrap';
import { readUserDetails } from '@/lib/Header';

export default function MyProfile({ name }: { name: string }) {
  const [user, setUser] = useState<{ email?: string; since?: string }>({});

  useEffect(() => { setUser(readUserDetails()); }, []);

  const details = [
    { label: 'Full name', value: name },
    { label: 'Email address', value: user.email || 'Not added' },
    { label: 'Member since', value: user.since ? new Date(user.since).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) : 'Not available' },
    { label: 'Account type', value: 'Customer' },
  ];

  return (
    <section aria-labelledby="profile-heading">
      <h2 id="profile-heading" className="account-heading">My Profile</h2>
      <Row xs={1} sm={2} className="g-3">
        {details.map(item => (
          <Col key={item.label}>
            <div className="cart-card account-stat">
              <span>{item.label}</span>
              <strong className="account-detail">{item.value}</strong>
            </div>
          </Col>
        ))}
      </Row>
    </section>
  );
}
