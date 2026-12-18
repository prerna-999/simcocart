import { type InvoiceData } from '@/lib/invoice';
import { money } from '@/lib/orders';

const m = (p: number) => money(p / 100);

export default function InvoiceTemplate({ data: d }: { data: InvoiceData }) {
  const o = d.order;

  return (
    <article className="invoice-sheet cart-card">
      <h1>Tax Invoice</h1>

      {(d.seller.gstin === 'Not configured' || d.lines.some((l) => !l.hsn)) && (
        <p className="invoice-demo">
          Demo invoice. Not a valid tax invoice until the seller GSTIN and HSN
          details are connected.
        </p>
      )}

      <p>
        Invoice: {d.invoiceNo}
        <br />
        Invoice date: {new Date(d.invoiceDate).toLocaleDateString('en-IN')}
        <br />
        Order: {o.id} · {new Date(o.at).toLocaleString('en-IN')}
      </p>

      <div className="orders-grid">
        <section>
          <h2>Sold by</h2>
          <p>
            {d.seller.name}
            <br />
            {d.seller.address}
            <br />
            State: {d.seller.state} ({d.seller.stateCode})
            <br />
            GSTIN: {d.seller.gstin}
          </p>
        </section>

        <section>
          <h2>Billed to / Shipped to</h2>
          <p>
            {d.buyer.name}
            <br />
            {d.buyer.line}, {d.buyer.city} {d.buyer.pincode}
            <br />
            {d.buyer.phone}
            <br />
            Place of supply: {d.placeOfSupply}
          </p>
        </section>
      </div>

      <div className="invoice-scroll">
        <table>
          <thead>
            <tr>
              {['#', 'Description', 'HSN', 'Qty', 'Unit price', 'Taxable value', 'GST %', 'Tax', 'Total'].map((h) => (
                <th scope="col" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.lines.map((l, i) => (
              <tr key={i}>
                <td>{i + 1}</td>
                <td>{l.title}</td>
                <td>{l.hsn || '—'}</td>
                <td>{l.qty}</td>
                <td>{m(l.unit)}</td>
                <td>{m(l.taxable)}</td>
                <td>{l.rate}%</td>
                <td>{m(l.tax)}</td>
                <td>
                  {l.title === 'Delivery charges' && !l.total ? 'FREE' : m(l.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Tax summary</h2>
      <div className="invoice-scroll">
        <table>
          <thead>
            <tr>
              {['GST %', 'Taxable value', 'CGST', 'SGST', 'IGST', 'Total tax'].map((h) => (
                <th scope="col" key={h}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.taxSummary.map((t) => (
              <tr key={t.rate}>
                <td>{t.rate}%</td>
                <td>{m(t.taxable)}</td>
                <td>{m(t.cgst)}</td>
                <td>{m(t.sgst)}</td>
                <td>{m(t.igst)}</td>
                <td>{m(t.tax)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="invoice-totals">
        <p>
          Subtotal (GST inclusive): {m(d.subtotal)}
          <br />
          Discount: −{m(d.discount)}
          <br />
          Delivery: {m(d.delivery)}
          <br />
          CGST included: {m(d.taxSummary.reduce((s, t) => s + t.cgst, 0))}
          <br />
          SGST included: {m(d.taxSummary.reduce((s, t) => s + t.sgst, 0))}
          <br />
          IGST included: {m(d.taxSummary.reduce((s, t) => s + t.igst, 0))}
          {d.roundOff !== 0 && (
            <>
              <br />
              Round off / adjustment: {m(d.roundOff)}
            </>
          )}
        </p>
        <h2>Grand total: {m(d.total)}</h2>
        <p>{d.amountInWords}</p>
      </section>

      <p>
        Payment: {o.paymentLabel || o.payment} ·{' '}
        {o.paymentStatus === 'paid'
          ? 'Paid'
          : o.paymentStatus === 'pending_cod'
            ? 'Pay on delivery'
            : ''}
      </p>

      <p>
        Declaration: Amounts shown are based on the recorded order. This is a
        computer generated invoice.
      </p>
    </article>
  );
}