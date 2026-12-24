import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { Col, Container, Form, Row } from 'react-bootstrap';
import {
  FaBoxOpen,
  FaCreditCard,
  FaHeadset,
  FaPaperPlane,
  FaQuestion,
  FaTag,
  FaTruck,
  FaUndo,
  FaUser,
} from 'react-icons/fa';

import { useUser } from '@/components/hooks/useHeaderState';
import { readUserDetails } from '@/lib/Header';
import { CATEGORIES, addQuery } from '@/lib/support';

const EMPTY = {
  name: '',
  email: '',
  mobile: '',
  orderId: '',
  category: '',
  subject: '',
  message: '',
};
type Field = keyof typeof EMPTY;

// same order as CATEGORIES
const ICONS = [
  FaTruck,
  FaUndo,
  FaCreditCard,
  FaBoxOpen,
  FaTruck,
  FaUser,
  FaTag,
  FaQuestion,
];

export default function HelpSupportPage() {
  const user = useUser();
  const [v, setV] = useState(EMPTY);
  const [files, setFiles] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [sent, setSent] = useState('');

  useEffect(() => {
    if (user)
      setV((old) => ({
        ...old,
        name: old.name || user,
        email: old.email || readUserDetails().email || '',
      }));
  }, [user]);

  const set = (key: Field, value: string) => {
    setV((old) => ({ ...old, [key]: value }));
    setSent('');
  };

  const pick = (category: string) => {
    set('category', category);
    document
      .getElementById('query-form')
      ?.scrollIntoView({ behavior: 'smooth' });
  };

  const addFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const list = Array.from(e.target.files ?? []);
    if (list.length > 5 || list.some((f) => f.size > 5 * 1024 * 1024)) {
      e.target.value = '';
      setFiles([]);
      return setError('Add up to 5 files, 5 MB each.');
    }
    setError('');
    setFiles(list.map((f) => f.name));
  };

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    if (!v.name.trim() || !v.category || !v.subject.trim() || !v.message.trim())
      return setError('Please fill all required fields.');
    if (!/^\S+@\S+\.\S+$/.test(v.email))
      return setError('Enter a valid email address.');
    try {
      setSent(addQuery({ ...v, files }).id);
    } catch {
      return setError(
        'Could not save your query. Please enable browser storage.',
      );
    }
    setError('');
    setFiles([]);
    setV((old) => ({ ...EMPTY, name: old.name, email: old.email }));
    form.reset();
  };

  const field = (
    key: Field,
    label: string,
    required = false,
    type = 'text',
  ) => (
    <Col md={6}>
      <Form.Group controlId={'q-' + key}>
        <Form.Label>
          {label}
          {required && ' *'}
        </Form.Label>
        <Form.Control
          type={type}
          required={required}
          value={v[key]}
          onChange={(e) => set(key, e.target.value)}
        />
      </Form.Group>
    </Col>
  );

  return (
    <Container className="help-page">
      <Head>
        <title>Help &amp; Support | Simcocart</title>
      </Head>

      <header className="help-hero">
        <span className="help-badge">
          <FaHeadset aria-hidden /> Help &amp; Support
        </span>
        <h1>Hey! How can we help you?</h1>
        <p>Pick a topic and tell us what happened.</p>
        <Link href="/profile?tab=help">View my queries →</Link>
      </header>

      <div className="help-topics">
        {CATEGORIES.map(([title, text], i) => {
          const Icon = ICONS[i];
          return (
            <button
              type="button"
              key={title}
              aria-pressed={v.category === title}
              onClick={() => pick(title)}
            >
              <i>
                <Icon aria-hidden />
              </i>
              <strong>{title}</strong>
              <span>{text}</span>
            </button>
          );
        })}
      </div>

      <Form id="query-form" className="help-form" noValidate onSubmit={submit}>
        <h2>Raise a support query</h2>
        <p className="help-note">Fields marked * are required.</p>
        <Row className="g-3">
          {field('name', 'Full name', true)}
          {field('email', 'Email address', true, 'email')}
          {field('mobile', 'Mobile number', false, 'tel')}
          {field('orderId', 'Order ID')}
          <Col md={6}>
            <Form.Group controlId="q-category">
              <Form.Label>Query category *</Form.Label>
              <Form.Select
                value={v.category}
                onChange={(e) => set('category', e.target.value)}
              >
                <option value="">Choose a category</option>
                {CATEGORIES.map(([title]) => (
                  <option key={title}>{title}</option>
                ))}
              </Form.Select>
            </Form.Group>
          </Col>
          {field('subject', 'Query subject', true)}
          <Col xs={12}>
            <Form.Group controlId="q-message">
              <Form.Label>Detailed message *</Form.Label>
              <Form.Control
                as="textarea"
                rows={5}
                maxLength={1000}
                value={v.message}
                onChange={(e) => set('message', e.target.value)}
              />
            </Form.Group>
          </Col>
          <Col xs={12}>
            <Form.Group controlId="q-files">
              <Form.Label>
                Photos or PDF (optional, up to 5, 5 MB each)
              </Form.Label>
              <Form.Control
                type="file"
                multiple
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                onChange={addFiles}
              />
            </Form.Group>
          </Col>
        </Row>
        {error && (
          <p className="help-error" role="alert">
            {error}
          </p>
        )}
        {sent && (
          <p className="help-ok" role="status">
            Query {sent} saved.{' '}
            <Link href="/profile?tab=help">View my queries</Link>
          </p>
        )}
        <button type="submit" className="help-submit">
          <FaPaperPlane aria-hidden /> Submit query
        </button>
      </Form>
    </Container>
  );
}