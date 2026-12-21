import { useEffect, useState } from 'react';
import Link from 'next/link';
import { readQueries, type Query } from '@/lib/support';

export default function MyQueries() {
  const [list, setList] = useState<Query[]>();
  useEffect(() => { setList(readQueries()); }, []);

  return (
    <section aria-labelledby="help-heading">
      <h2 id="help-heading" className="account-heading">Help &amp; Support · My queries</h2>
      <div className="help-banner">
        <span>Questions about an order, a return or your account?</span>
        <Link href="/help-support" className="account-btn account-btn-light">Raise a new query</Link>
      </div>
      {list?.length === 0 && <div className="help-empty">
        <strong>No queries yet</strong>
        <span>Queries you raise will appear here.</span>
      </div>}
      {list?.map(q => (
        <details key={q.id} className="cart-card help-query">
          <summary>
            <span className="help-status">{q.status}</span>
            <small>{q.id}</small>
            <strong>{q.subject}</strong>
            <small>{q.category} · {new Date(q.at).toLocaleString('en-IN')}</small>
          </summary>
          <p>{q.message}</p>
          {q.orderId && <p>Order ID: {q.orderId}</p>}
          {q.files.length > 0 && <p>Files: {q.files.join(', ')}</p>}
        </details>
      ))}
    </section>
  );
}
