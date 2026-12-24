import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useEffect, useState } from 'react';
import { Container } from 'react-bootstrap';

import { PageSkeleton, showToast } from '@/components/feedback';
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
  const [downloading, setDownloading] = useState(false);

  const downloadPdf = async (fileName: string) => {
    const sheet = document.querySelector<HTMLElement>('.invoice-sheet');
    if (!sheet) return;

    setDownloading(true);

    try {
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import('html2canvas-pro'),
        import('jspdf'),
      ]);

      // windowWidth keeps the desktop table layout in the PDF, even on a phone
      const canvas = await html2canvas(sheet, {
        scale: 2,
        windowWidth: 1000,
        onclone: (_doc, el) => {
          el.style.width = '900px';
          el.style.maxWidth = 'none';
          el.style.boxShadow = 'none';
        },
      });

      const pdf = new jsPDF('p', 'mm', 'a4');
      const width = 190;
      const height = (canvas.height * width) / canvas.width;
      const image = canvas.toDataURL('image/jpeg', 0.95);
      const pageHeight = 277;

      for (let page = 0; page * pageHeight < height; page++) {
        if (page) pdf.addPage();

        pdf.addImage(image, 'JPEG', 10, 10 - page * pageHeight, width, height);

        // white margins so content does not repeat between pages
        pdf.setFillColor(255, 255, 255);
        pdf.rect(0, 0, 210, 10, 'F');
        pdf.rect(0, 10 + pageHeight, 210, 10, 'F');
      }

      pdf.save(fileName);
    } catch {
      showToast('PDF download failed. Please try again.');
    }

    setDownloading(false);
  };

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

  if (!orders || !router.isReady) {
    return <PageSkeleton label="Loading invoice…" />;
  }

  if (!order) {
    return (
      <Container>
        <h1>Order not found</h1>
        <Link href="/orders">All orders</Link>
      </Container>
    );
  }

  const data = buildInvoice(order, state);
  const fileName =
    'Invoice-' + String(data.invoiceNo).replace(/[^\w-]+/g, '-') + '.pdf';

  return (
    <Container className="cart-page invoice-page">
      <Head>
        <title>{'Invoice ' + data.invoiceNo + ' | Simcocart'}</title>
        <meta name="robots" content="noindex" />
      </Head>

      <div className="invoice-toolbar orders-actions">
        <Link className="back-btn" href={path}>
          ← Back to order
        </Link>

        <button
          type="button"
          disabled={downloading}
          onClick={() => downloadPdf(fileName)}
        >
          {downloading ? 'Preparing PDF…' : 'Download PDF'}
        </button>
      </div>

      <InvoiceTemplate data={data} />
    </Container>
  );
}