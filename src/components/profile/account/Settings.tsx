import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { Alert, Form } from 'react-bootstrap';
import { setUserName } from '@/lib/Header';

const MAX_NAME = 50;

export default function Settings({ name }: { name: string }) {
  const [value, setValue] = useState(name);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    setSaved(false);
    if (!trimmed) return setError('Enter a display name.');
    if (trimmed.length > MAX_NAME) return setError(`Display name can be at most ${MAX_NAME} characters.`);
    try {
      setUserName(trimmed);
    } catch {
      return setError('Could not save your name. Please enable browser storage.');
    }
    setError('');
    setValue(trimmed);
    setSaved(true);
  };

  return (
    <section aria-labelledby="settings-heading">
      <h2 id="settings-heading" className="account-heading">Settings</h2>

      <div className="cart-card">
        <h3 className="account-subheading">Display name</h3>
        <Form noValidate onSubmit={submit}>
          <Form.Label htmlFor="settings-name">Name shown in your greeting</Form.Label>
          <Form.Control
            id="settings-name"
            value={value}
            autoComplete="name"
            isInvalid={!!error}
            aria-describedby={error ? 'settings-name-error' : undefined}
            onChange={e => { setValue(e.target.value); setSaved(false); }}
          />
          <Form.Control.Feedback type="invalid" id="settings-name-error">{error}</Form.Control.Feedback>
          <div role="status">
            {saved && <Alert variant="success" className="py-2 mt-3 mb-0">Display name updated.</Alert>}
          </div>
          <button type="submit" className="pincode-apply mt-3">Save name</button>
        </Form>
      </div>

      <div className="cart-card">
        <h3 className="account-subheading">Privacy</h3>
        <Link href="/cookie-setting" className="cart-link">Cookie settings</Link>
      </div>

      <div className="cart-card">
        <h3 className="account-subheading">Session</h3>
        <button type="button" className="btn btn-outline-secondary" onClick={() => setUserName(null)}>Log out</button>
      </div>
    </section>
  );
}
