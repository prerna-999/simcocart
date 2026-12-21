import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Col, Form, Row } from 'react-bootstrap';
import { useAddresses } from '@/components/hooks/useAddresses';
import { readUserDetails, setUserName } from '@/lib/Header';
import { readOrders } from '@/lib/orders';

const TABS = ['Profile', 'Delete Account'];

export default function Settings({ name }: { name: string }) {
  const [tab, setTab] = useState(TABS[0]);
  const [value, setValue] = useState(name);
  const [email, setEmail] = useState('');
  const [user, setUser] = useState<{ since?: string; mobile?: string }>({});
  const [orders, setOrders] = useState(0);
  const [message, setMessage] = useState('');
  const [confirming, setConfirming] = useState(false);
  const addresses = useAddresses();

  useEffect(() => {
    const details = readUserDetails();
    setUser(details);
    setEmail(details.email ?? '');
    setOrders(readOrders().length);
  }, []);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > 50) return setMessage('Enter a name of up to 50 characters.');
    if (email.trim() && !/^\S+@\S+\.\S+$/.test(email.trim())) return setMessage('Enter a valid email address.');
    try {
      setUserName(trimmed, email.trim());
      setMessage('Changes saved.');
    } catch {
      setMessage('Could not save. Please enable browser storage.');
    }
  };

  const remove = () => {
    Object.keys(localStorage)
      .filter(key => key.startsWith('simcocart_') || key === 'sc-remember-mobile')
      .forEach(key => localStorage.removeItem(key));
    window.location.assign('/');
  };

  return (
    <section aria-labelledby="settings-heading">
      <h2 id="settings-heading" className="account-heading">Account Settings</h2>
      <div className="settings-tabs">
        {TABS.map(t => <button type="button" key={t} aria-pressed={tab === t} onClick={() => { setTab(t); setConfirming(false); setMessage(''); }}>{t}</button>)}
      </div>

      {tab === 'Profile' && (
        <div className="cart-card">
          <h3 className="account-subheading">Profile</h3>
          <p>Your name and email are used on your Simcocart account.</p>
          <Form noValidate onSubmit={submit}>
            <Row className="g-3">
              <Col md={6}>
                <Form.Group controlId="set-name"><Form.Label>Full name</Form.Label>
                  <Form.Control value={value} autoComplete="name" onChange={e => { setValue(e.target.value); setMessage(''); }} /></Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group controlId="set-email"><Form.Label>Email</Form.Label>
                  <Form.Control type="email" value={email} placeholder="you@example.com" autoComplete="email" onChange={e => { setEmail(e.target.value); setMessage(''); }} /></Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group controlId="set-mobile"><Form.Label>Mobile number</Form.Label>
                  <Form.Control disabled value={user.mobile ? '+91 ' + user.mobile : 'Not available'} /></Form.Group>
                <div className="settings-hint">
                  <small>Need to change your number?</small>
                  <Link href="/help-support" className="account-btn">Contact support</Link>
                </div>
              </Col>
              <Col md={6}>
                <div className="form-label">Account</div>
                <div className="settings-chips">
                  {user.since && <span>Member since {new Date(user.since).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</span>}
                  <span>{orders} orders</span>
                  <span>{addresses?.length ?? 0} saved addresses</span>
                </div>
              </Col>
            </Row>
            <button type="submit" className="settings-save">Save changes</button>
            <p role="status">{message}</p>
          </Form>
          <Link href="/cookie-setting" className="account-btn">Cookie settings</Link>
        </div>
      )}

      {tab === 'Delete Account' && (
        <div className="cart-card">
          <h3 className="account-subheading">Delete Account</h3>
          <p>This removes your profile, orders, addresses, wishlist, cart and other Simcocart data saved in this browser. It cannot be undone.</p>
          {confirming ? (
            <div className="settings-tabs">
              <button type="button" className="settings-danger" onClick={remove}>Yes, delete everything</button>
              <button type="button" onClick={() => setConfirming(false)}>Cancel</button>
            </div>
          ) : (
            <button type="button" className="settings-danger" onClick={() => setConfirming(true)}>Delete account</button>
          )}
        </div>
      )}
    </section>
  );
}
