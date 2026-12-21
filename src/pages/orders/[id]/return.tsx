import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container, Form } from 'react-bootstrap';
import { useOrdersData } from '@/components/hooks/useOrder';
import { PageSkeleton, showToast } from '@/components/feedback';
import { money, type Order } from '@/lib/orders';
import { RETURN_REASONS, createReturn, eligibility, estimateLabel, isReplacementAvailable, refundEstimate, remainingQty, validateReturn, type ReturnErrors, type ReturnInput } from '@/lib/returns';
import { compressImage, saveReturnPhotos } from '@/lib/returnPhotos';

const STEPS = ['Item', 'Reason', 'Refund & pickup', 'Review'];
const KEYS: (keyof ReturnErrors)[][] = [['item', 'qty'], ['item', 'reason', 'comment', 'photos'], ['resolution', 'refundMethod', 'bank', 'pickup'], []];

export default function ReturnPage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const orders = useOrdersData('/orders/' + encodeURIComponent(id) + '/return');
  const order = orders?.find(o => o.id === id);
  if (!orders || !router.isReady) return <PageSkeleton label="Loading return form…" />;
  if (!order) return <Container><h1>Order not found</h1><Link href="/orders">All orders</Link></Container>;
  return <Flow order={order} initial={Number(router.query.item ?? -1)} />;
}

function Flow({ order, initial }: { order: Order; initial: number }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [photos, setPhotos] = useState<string[]>([]);
  const [errors, setErrors] = useState<ReturnErrors>({});
  const [busy, setBusy] = useState(false);
  const [v, setV] = useState<ReturnInput>({ itemIndex: initial, qty: 1, comment: '', photoCount: 0, pickup: { ...order.address }, bank: { holder: '', account: '', confirm: '', ifsc: '' }, terms: false });
  const heading = useRef<HTMLHeadingElement>(null);
  const set = (patch: Partial<ReturnInput>) => setV(old => ({ ...old, ...patch }));
  const item = order.items[v.itemIndex];
  const why = RETURN_REASONS.find(r => r.code === v.reason);
  const back = '/orders/' + encodeURIComponent(order.id);
  const cod = order.payment === 'Cash on Delivery';

  useEffect(() => { heading.current?.focus(); }, [step]);

  const addPhotos = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []).slice(0, 4 - photos.length);
    e.target.value = '';
    setBusy(true);
    try {
      const added = await Promise.all(files.map(compressImage));
      const next = [...photos, ...added];
      setPhotos(next); set({ photoCount: next.length });
    } catch (err) {
      setErrors({ photos: err instanceof Error ? err.message : 'Could not add photo' });
    }
    setBusy(false);
  };

  const next = () => {
    const all = validateReturn(order, v);
    const found = step === 3 ? all : Object.fromEntries(Object.entries(all).filter(([k]) => KEYS[step].includes(k as keyof ReturnErrors)));
    setErrors(found);
    if (Object.keys(found).length) return;
    if (step < 3) return setStep(step + 1);
    const result = createReturn(order, v);
    if ('errors' in result) return setErrors(result.errors);
    try { saveReturnPhotos(result.request.id, photos); } catch (err) { showToast(err instanceof Error ? err.message : 'Photos not saved'); }
    router.push(back + '#returns');
  };

  const radio = (name: string, label: string, checked: boolean, onChange: () => void) => (
    <label key={label} className="ret-chip">
      <input type="radio" name={name} checked={checked} onChange={onChange} />
      <span>{label}</span>
    </label>
  );

  return (
    <Container className="cart-page orders-page ret-page">
      <Head><title>Return or replace | Simcocart</title><meta name="robots" content="noindex" /></Head>
      <Link className="back-btn" href={back}>← Order {order.id}</Link>
      <h1>Return or replace</h1>
      <ol className="ret-steps">
        {STEPS.map((name, i) => <li key={name} className={i < step ? 'is-done' : undefined} aria-current={i === step ? 'step' : undefined}>{i + 1}. {name}</li>)}
      </ol>
      <div className="ret-layout">
      <section className="cart-card">
        <h2 ref={heading} tabIndex={-1}>{STEPS[step]}</h2>
        {Object.values(errors).length > 0 && <div className="alert alert-danger" role="alert">{Object.values(errors).map(m => <div key={m}>{m}</div>)}</div>}

        {step === 0 && <>
          {order.items.map((it, i) => {
            const check = eligibility(order, it);
            return (
              <label key={i} className="ret-item">
                <input type="radio" name="item" checked={v.itemIndex === i} disabled={!check.eligible} onChange={() => set({ itemIndex: i, qty: 1 })} />
                {it.imageUrl && <img src={it.imageUrl} alt="" width={64} height={64} />}
                <span><strong>{it.title}</strong><small>{it.options} · Qty {it.qty} · {money(it.price)}</small>{!check.eligible && <small>{check.reason}</small>}</span>
              </label>
            );
          })}
          {item && <Form.Group controlId="qty" className="ret-qty"><Form.Label>Quantity</Form.Label>
            <Form.Select value={v.qty} onChange={e => set({ qty: Number(e.target.value) })}>
              {Array.from({ length: remainingQty(order, v.itemIndex) }, (_, i) => <option key={i}>{i + 1}</option>)}
            </Form.Select></Form.Group>}
        </>}

        {step === 1 && <>
          <fieldset className="ret-chips"><legend className="h6">Reason (required)</legend>
            {RETURN_REASONS.map(r => radio('reason', r.label, v.reason === r.code, () => set({ reason: r.code, resolution: undefined })))}
          </fieldset>
          {why?.helper && <p>{why.helper}</p>}
          <Form.Group controlId="comment" className="mb-3"><Form.Label>Comment{v.reason === 'other' ? ' (required)' : ''}</Form.Label>
            <Form.Control as="textarea" rows={3} maxLength={500} value={v.comment} onChange={e => set({ comment: e.target.value })} /></Form.Group>
          <Form.Group controlId="photos" className="ret-drop"><Form.Label>Photos, up to 4{why?.photoRequired ? ' (required)' : ''}</Form.Label>
            <Form.Control type="file" multiple accept="image/jpeg,image/png,image/webp" onChange={addPhotos} disabled={busy || photos.length >= 4} /></Form.Group>
          <div className="d-flex gap-2 flex-wrap mt-2">
            {photos.map((src, i) => <button key={i} type="button" className="btn btn-light p-1" aria-label={`Remove photo ${i + 1}`}
              onClick={() => { const rest = photos.filter((_, n) => n !== i); setPhotos(rest); set({ photoCount: rest.length }); }}>
              <img src={src} alt="" width={64} height={64} className="object-fit-cover" /> ×</button>)}
          </div>
        </>}

        {step === 2 && item && <>
          <fieldset className="ret-chips"><legend className="h6">Refund or replacement</legend>
            {radio('res', `Refund (${money(refundEstimate(order, item, v.qty))})`, v.resolution === 'refund', () => set({ resolution: 'refund' }))}
            {why?.replacementAllowed && isReplacementAvailable(item) && radio('res', 'Replacement', v.resolution === 'replacement', () => set({ resolution: 'replacement' }))}
          </fieldset>
          {cod && v.resolution === 'refund' && <fieldset className="ret-chips"><legend className="h6">Refund method</legend>
            {radio('method', 'Bank transfer', v.refundMethod === 'bank', () => set({ refundMethod: 'bank' }))}
            {radio('method', 'Store credit', v.refundMethod === 'store_credit', () => set({ refundMethod: 'store_credit' }))}
            {v.refundMethod === 'bank' && v.bank && (['holder', 'account', 'confirm', 'ifsc'] as const).map(k =>
              <Form.Group key={k} controlId={k} className="mb-2"><Form.Label>{{ holder: 'Account holder', account: 'Account number', confirm: 'Confirm account number', ifsc: 'IFSC' }[k]}</Form.Label>
                <Form.Control value={v.bank?.[k] ?? ''} autoComplete="off" onChange={e => v.bank && set({ bank: { ...v.bank, [k]: e.target.value } })} /></Form.Group>)}
          </fieldset>}
          <h3 className="h6 mt-3">Pickup</h3>
          {(['name', 'phone', 'line', 'city', 'pincode', 'preferred'] as const).map(k =>
            <Form.Group key={k} controlId={'pickup-' + k} className="mb-2"><Form.Label>{{ name: 'Name', phone: 'Phone', line: 'Address', city: 'City', pincode: 'Pincode', preferred: 'Preferred pickup date (optional)' }[k]}</Form.Label>
              <Form.Control type={k === 'preferred' ? 'date' : 'text'} value={v.pickup?.[k] ?? ''} onChange={e => v.pickup && set({ pickup: { ...v.pickup, [k]: e.target.value } })} /></Form.Group>)}
        </>}

        {step === 3 && item && <>
          <p><strong>{item.title}</strong> · Qty {v.qty}<br />{why?.label}{v.comment && ': ' + v.comment}<br />{photos.length} photo(s)</p>
          <p>{v.resolution === 'replacement' ? 'Replacement' : estimateLabel(refundEstimate(order, item, v.qty))}</p>
          <p>Pickup: {v.pickup?.name}, {v.pickup?.line}, {v.pickup?.city} {v.pickup?.pincode}</p>
          <Form.Check id="terms" checked={v.terms} onChange={e => set({ terms: e.target.checked })}
            label={<>I accept the <Link href="/refund-policy">refund</Link> and <Link href="/returns-replacements">returns</Link> policies</>} />
        </>}

      </section>
      <aside className="cart-card ret-summary" aria-label="Request summary">
        <h2>Summary</h2>
        <p>{item ? `${item.title} × ${v.qty}` : 'Select an item to continue'}</p>
        {item && v.resolution !== 'replacement' && <p>Estimated refund<strong>{money(refundEstimate(order, item, v.qty))}</strong></p>}
        <button type="button" className="ret-btn ret-primary" onClick={next} disabled={busy}>{step === 3 ? 'Submit request' : 'Continue'}</button>
        {step > 0 && <button type="button" className="ret-btn" onClick={() => { setErrors({}); setStep(step - 1); }}>Back</button>}
      </aside>
      </div>
    </Container>
  );
}