import { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container } from 'react-bootstrap';
import { useOrdersData } from '@/components/hooks/useOrder';
import InvoiceTemplate from '@/components/orders/InvoiceTemplate';
import { buildInvoice, invoiceNumber } from '@/lib/invoice';
import { saveOrder } from '@/lib/orders';
import { lookupAreas } from '@/lib/postalAreas';

export default function InvoicePage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const path = '/orders/' + encodeURIComponent(id);
  const orders = useOrdersData(path + '/invoice');
  const order = orders?.find((o) => o.id === id);
  const pin = order?.address.pincode;
  const [state, setState] = useState<string>();

  useEffect(() => {
    setState(undefined);
    if (!pin) return;

    const controller = new AbortController();

    lookupAreas(pin, controller.signal)
      .then((a) => {
        if (!controller.signal.aborted) setState(a[0]?.state);
      })
      .catch(() => {});

    return () => controller.abort();
  }, [pin]);

  useEffect(() => {
    if (order && !order.invoiceNo) {
      saveOrder({ ...order, invoiceNo: invoiceNumber(order) });
    }
  }, [order]);

  if (!orders || !router.isReady) return null;

  if (!order) {
    return (
      <Container>
        <h1>Order not found</h1>
        <Link href="/orders">All orders</Link>
      </Container>
    );
  }

  const data = buildInvoice(order, state);

  return (
    <Container className="cart-page invoice-page">
      <Head>
        <title>{'Invoice ' + data.invoiceNo + ' | Simcocart'}</title>
        <meta name="robots" content="noindex" />
      </Head>

      <div className="invoice-toolbar orders-actions">
        <Link href={path}>← Back to order</Link>
        <button onClick={() => window.print()}>Print / Save as PDF</button>
      </div>

      <InvoiceTemplate data={data} />
    </Container>
  );
}