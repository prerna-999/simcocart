import { useEffect, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Container, Form, Modal } from 'react-bootstrap';
import { useOrdersData } from '@/components/hooks/useOrder';
import { useAddresses } from '@/components/hooks/useAddresses';
import { PageSkeleton } from '@/components/feedback';
import PhotoThumbs from '@/components/reviews/PhotoViewer';
import PhotoPicker from '@/components/reviews/PhotoPicker';
import AddressForm from '@/components/profile/account/AddressForm';
import {
  MAX_ADDRESSES,
  newAddressId,
  saveAddress,
  type AddressValues,
} from '@/lib/addresses';
import { money, readOrders, type Order } from '@/lib/orders';
import {
  POLICY_NOTES,
  RETURN_REASONS,
  createReturn,
  eligibility,
  isReplacementAvailable,
  refundEstimate,
  remainingQty,
  validateReturn,
  type BankDetails,
  type ReturnErrors,
  type ReturnInput,
  type ReturnRequest,
} from '@/lib/returns';
import { compressImage, saveReturnPhotos } from '@/lib/returnPhotos';

const STEPS = ['Items', 'Reason', 'Refund & pickup', 'Review'];
const KEYS: (keyof ReturnErrors)[][] = [
  ['item', 'qty'],
  ['item', 'reason', 'comment', 'photos'],
  ['resolution', 'refundMethod', 'bank', 'pickup'],
  ['terms'],
];
const BANK_LABELS: Record<keyof BankDetails, string> = {
  holder: 'Account holder',
  account: 'Account number',
  confirm: 'Confirm account number',
  ifsc: 'IFSC',
};

type Draft = {
  qty: number;
  reason?: ReturnInput['reason'];
  comment: string;
  photos: string[];
  resolution?: ReturnInput['resolution'];
  preference: string;
};
const BLANK: Draft = { qty: 1, comment: '', photos: [], preference: '' };
type Errors = Record<number, ReturnErrors>; // key -1: not tied to one item
type Done = { requests: ReturnRequest[]; problems: string[] };

export default function ReturnPage() {
  const router = useRouter();
  const id = typeof router.query.id === 'string' ? router.query.id : '';
  const orders = useOrdersData('/orders/' + encodeURIComponent(id) + '/return');
  const order = orders?.find((o) => o.id === id);
  if (!orders || !router.isReady)
    return <PageSkeleton label="Loading return form…" />;
  if (!order)
    return (
      <Container>
        <h1>Order not found</h1>
        <Link href="/orders">All orders</Link>
      </Container>
    );
  return (
    <Flow
      key={order.id}
      order={order}
      initial={Number(router.query.item ?? -1)}
    />
  );
}

function Flow({ order, initial }: { order: Order; initial: number }) {
  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState<number[]>(() => {
    const item = order.items[initial];
    return item && eligibility(order, item).eligible ? [initial] : [];
  });
  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [busy, setBusy] = useState<number[]>([]);
  const [photoNotes, setPhotoNotes] = useState<Record<number, string>>({});
  const [errors, setErrors] = useState<Errors>({});
  const [pickupKey, setPickupKey] = useState('order');
  const [preferred, setPreferred] = useState('');
  const [method, setMethod] = useState<ReturnInput['refundMethod']>();
  const [bank, setBank] = useState<BankDetails>({
    holder: '',
    account: '',
    confirm: '',
    ifsc: '',
  });
  const [terms, setTerms] = useState(false);
  const [adding, setAdding] = useState(false);
  const [done, setDone] = useState<Done>();
  const submitted = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const doneHeading = useRef<HTMLHeadingElement>(null);
  const addresses = useAddresses();
  const back = '/orders/' + encodeURIComponent(order.id);
  const cod = order.payment === 'Cash on Delivery';

  const draft = (i: number) => drafts[i] ?? BLANK;
  const patch = (i: number, change: Partial<Draft>) =>
    setDrafts((old) => ({ ...old, [i]: { ...(old[i] ?? BLANK), ...change } }));
  const whyOf = (i: number) =>
    RETURN_REASONS.find((r) => r.code === draft(i).reason);
  const canReplace = (i: number) =>
    Boolean(whyOf(i)?.replacementAllowed) &&
    isReplacementAvailable(order.items[i]);
  const wantsPreference = (i: number) =>
    draft(i).reason === 'size_fit' &&
    draft(i).resolution === 'replacement' &&
    canReplace(i);

  const places = [
    {
      key: 'order',
      label: 'Delivery address for this order',
      ...order.address,
    },
    ...(addresses ?? []).map((a) => ({
      key: a.id,
      label: a.label,
      name: a.name,
      phone: a.phone,
      line: [a.apartment, a.line].filter(Boolean).join(', '),
      city: a.city,
      pincode: a.pincode,
    })),
  ];
  const place = places.find((p) => p.key === pickupKey) ?? places[0];
  const pickup = {
    name: place.name,
    phone: place.phone,
    line: place.line,
    city: place.city,
    pincode: place.pincode,
    preferred: preferred || undefined,
  };

  // lib/returns has no preference field, so it is saved as part of the comment.
  const inputFor = (i: number): ReturnInput => {
    const d = draft(i);
    const extra =
      wantsPreference(i) && d.preference.trim()
        ? 'Preferred size/color: ' + d.preference.trim()
        : '';
    return {
      itemIndex: i,
      qty: d.qty,
      reason: d.reason,
      comment:
        d.reason === 'other'
          ? d.comment
          : [d.comment.trim(), extra].filter(Boolean).join('\n'),
      photoCount: d.photos.length,
      resolution: d.resolution,
      refundMethod: method,
      bank,
      pickup,
      terms,
    };
  };

  useEffect(() => {
    heading.current?.focus();
  }, [step]);
  useEffect(() => {
    document
      .querySelector<HTMLElement>(
        '.ret-page [aria-invalid="true"], .ret-page [data-invalid]',
      )
      ?.focus();
  }, [errors]);
  useEffect(() => {
    if (done) doneHeading.current?.focus();
  }, [done]);

  const addPhotos = async (i: number, files: File[]) => {
    const room = 4 - draft(i).photos.length;
    setBusy((old) => [...old, i]);
    const results = await Promise.allSettled(
      files.slice(0, room).map(compressImage),
    );
    const added = results.flatMap((r) =>
      r.status === 'fulfilled' ? [r.value] : [],
    );
    const failed = results.find(
      (r): r is PromiseRejectedResult => r.status === 'rejected',
    );
    setDrafts((old) => {
      const d = old[i] ?? BLANK;
      return {
        ...old,
        [i]: { ...d, photos: [...d.photos, ...added].slice(0, 4) },
      };
    });
    setPhotoNotes((old) => ({
      ...old,
      [i]: failed
        ? failed.reason instanceof Error
          ? failed.reason.message
          : 'Could not add photo'
        : files.length > room
          ? 'Only 4 photos are allowed'
          : '',
    }));
    setBusy((old) => old.filter((n) => n !== i));
  };

  const validate = (at: number): Errors => {
    if (!selected.length) return { [-1]: { item: 'Select at least one item' } };
    const found: Errors = {};
    for (const i of selected) {
      // Step 1 has no reason controls, so ignore reason-specific return windows there.
      const all = validateReturn(
        order,
        at === 0 ? { ...inputFor(i), reason: undefined } : inputFor(i),
      );
      const here = Object.fromEntries(
        Object.entries(all).filter(([k]) =>
          KEYS[at].includes(k as keyof ReturnErrors),
        ),
      );
      if (Object.keys(here).length) found[i] = here;
    }
    return found;
  };

  const submit = () => {
    if (submitted.current) return;
    for (let at = 0; at < STEPS.length; at++) {
      const found = validate(at);
      if (Object.keys(found).length) {
        setStep(at);
        setErrors(found);
        return;
      }
    }
    submitted.current = true;
    const fresh = readOrders().find((o) => o.id === order.id) ?? order;
    const requests: ReturnRequest[] = [];
    const problems: string[] = [];
    const failed: Errors = {};
    for (const i of selected) {
      const title = order.items[i].title;
      try {
        const result = createReturn(fresh, inputFor(i));
        if ('errors' in result) {
          failed[i] = result.errors;
          problems.push(
            `${title}: not submitted. ${Object.values(result.errors).join('. ')}`,
          );
          continue;
        }
        requests.push(result.request);
        const { photos } = draft(i);
        try {
          if (photos.length) saveReturnPhotos(result.request.id, photos);
        } catch (err) {
          problems.push(
            `${title}: ${err instanceof Error ? err.message : 'Photos not saved'}`,
          );
        }
      } catch {
        failed[i] = {
          item: 'Could not save this request. Check that browser storage is enabled.',
        };
        problems.push(
          `${title}: not submitted. Could not save it on this device.`,
        );
      }
    }
    if (requests.length) return setDone({ requests, problems });
    submitted.current = false;
    setErrors(failed);
  };

  const next = () => {
    if (step === 3) return submit();
    const found = validate(step);
    setErrors(found);
    if (!Object.keys(found).length) setStep(step + 1);
  };

  // Error helpers: the message element and the matching ARIA attributes.
  const message = (i: number, k: keyof ReturnErrors) => errors[i]?.[k];
  const errorText = (id: string, text?: string) =>
    text ? (
      <span id={id} className="ret-error">
        {text}
      </span>
    ) : null;
  const aria = (id: string, text?: string) => ({
    'aria-invalid': text ? true : undefined,
    'aria-describedby': text ? id : undefined,
  });
  const shared = (k: keyof ReturnErrors) =>
    Object.values(errors)
      .map((e) => e[k])
      .find(Boolean);

  const radio = (
    name: string,
    label: string,
    checked: boolean,
    onChange: () => void,
    errorId: string,
    error?: string,
  ) => (
    <label key={label} className="ret-chip">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        {...aria(errorId, error)}
      />
      <span>{label}</span>
    </label>
  );

  const head = (
    <Head>
      <title>Return or replace | Simcocart</title>
      <meta name="robots" content="noindex" />
    </Head>
  );

  if (done) {
    const kinds = Array.from(new Set(done.requests.map((r) => r.resolution)));
    return (
      <Container className="cart-page orders-page ret-page">
        {head}
        <section className="cart-card ret-done">
          <div role="status">
            <span className="ret-icon" aria-hidden="true">
              ✓
            </span>
            <h1 ref={doneHeading} tabIndex={-1}>
              Request submitted
            </h1>
            {done.requests.map((r) => (
              <p key={r.id}>
                {r.title}
                <br />
                Request ID: <strong>{r.id}</strong>
              </p>
            ))}
          </div>
          {done.problems.length > 0 && (
            <div className="ret-alert" role="alert">
              {done.problems.map((p) => (
                <div key={p}>{p}</div>
              ))}
            </div>
          )}
          <ol>
            <li>
              <strong>Approval</strong>
              <br />
              {POLICY_NOTES.approved}
            </li>
            <li>
              <strong>Pickup</strong>
              <br />
              {POLICY_NOTES.inspection}
            </li>
            <li>
              <strong>
                {kinds
                  .map((k) => (k === 'refund' ? 'Refund' : 'Replacement'))
                  .join(' and ')}
              </strong>
              {kinds.map((k) => (
                <div key={k}>{POLICY_NOTES[k]}</div>
              ))}
            </li>
          </ol>
          <Link className="ret-btn ret-primary" href={back + '#returns'}>
            Track request
          </Link>
          <Link className="ret-btn" href={back}>
            Back to order
          </Link>
          <Link className="ret-btn" href="/">
            Continue shopping
          </Link>
        </section>
      </Container>
    );
  }

  const refunding = selected.filter(
    (i) => draft(i).resolution !== 'replacement',
  );
  const total =
    refunding.reduce(
      (sum, i) =>
        sum +
        Math.round(refundEstimate(order, order.items[i], draft(i).qty) * 100),
      0,
    ) / 100;
  const problems = Object.entries(errors).flatMap(([key, list]) =>
    Object.values(list).map((text) =>
      Number(key) < 0 ? text : `${order.items[Number(key)].title}: ${text}`,
    ),
  );

  return (
    <Container className="cart-page orders-page ret-page">
      {head}
      <Link className="back-btn" href={back}>
        ← Order {order.id}
      </Link>
      <h1>Return or replace</h1>
      <ol className="ret-steps">
        {STEPS.map((name, i) => (
          <li
            key={name}
            className={i < step ? 'is-done' : undefined}
            aria-current={i === step ? 'step' : undefined}
          >
            {i + 1}. {name}
          </li>
        ))}
      </ol>
      <div className="ret-layout">
        <section className="cart-card">
          <h2 ref={heading} tabIndex={-1}>
            {STEPS[step]}
          </h2>
          {problems.length > 0 && (
            <div className="ret-alert" role="alert">
              {Array.from(new Set(problems)).map((p) => (
                <div key={p}>{p}</div>
              ))}
            </div>
          )}

          {step === 0 &&
            order.items.map((item, i) => {
              const check = eligibility(order, item);
              const checked = selected.includes(i);
              const error = message(i, 'item') ?? message(-1, 'item');
              const note = !check.eligible ? check.reason : error;
              return (
                <div key={i} className="ret-item">
                  <label className="ret-pick">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={!check.eligible && !checked}
                      aria-invalid={error && check.eligible ? true : undefined}
                      aria-describedby={note ? `ret-pick-${i}` : undefined}
                      onChange={(e) =>
                        setSelected((old) =>
                          e.target.checked
                            ? [...old, i].sort((a, b) => a - b)
                            : old.filter((n) => n !== i),
                        )
                      }
                    />
                    {item.imageUrl ? (
                      <img src={item.imageUrl} alt="" width={64} height={64} />
                    ) : (
                      <span className="ret-noimg" aria-hidden="true" />
                    )}
                    <span>
                      <strong>{item.title}</strong>
                      <small>{item.options}</small>
                      <small>
                        {money(item.price)} · Ordered {item.qty}
                      </small>
                    </span>
                  </label>
                  {errorText(`ret-pick-${i}`, note)}
                  {checked && check.eligible && (
                    <Form.Group
                      controlId={`ret-qty-${i}`}
                      className="ret-qty mt-2"
                    >
                      <Form.Label>Quantity</Form.Label>
                      <Form.Select
                        value={draft(i).qty}
                        {...aria(`ret-qty-error-${i}`, message(i, 'qty'))}
                        onChange={(e) =>
                          patch(i, { qty: Number(e.target.value) })
                        }
                      >
                        {Array.from(
                          { length: remainingQty(order, i) },
                          (_, n) => (
                            <option key={n} value={n + 1}>
                              {n + 1}
                            </option>
                          ),
                        )}
                      </Form.Select>
                      {errorText(`ret-qty-error-${i}`, message(i, 'qty'))}
                    </Form.Group>
                  )}
                </div>
              );
            })}

          {step === 1 &&
            selected.map((i) => {
              const d = draft(i);
              const why = whyOf(i);
              const id = `ret-${i}`;
              const reasonError = message(i, 'reason') ?? message(i, 'item');
              const photoError = message(i, 'photos') ?? photoNotes[i];
              return (
                <div key={i} className="ret-group">
                  <h3>{order.items[i].title}</h3>
                  <fieldset className="ret-chips">
                    <legend>Reason (required)</legend>
                    {RETURN_REASONS.map((r) =>
                      radio(
                        `reason-${i}`,
                        r.label,
                        d.reason === r.code,
                        () =>
                          patch(i, {
                            reason: r.code,
                            preference: '',
                            resolution:
                              r.replacementAllowed &&
                              isReplacementAvailable(order.items[i])
                                ? undefined
                                : 'refund',
                          }),
                        id + '-reason',
                        reasonError,
                      ),
                    )}
                    {errorText(id + '-reason', reasonError)}
                  </fieldset>
                  {why?.helper && <p>{why.helper}</p>}
                  <Form.Group controlId={id + '-comment'} className="mb-3">
                    <Form.Label>
                      Comment
                      {d.reason === 'other' ? ' (required)' : ' (optional)'}
                    </Form.Label>
                    <Form.Control
                      as="textarea"
                      rows={3}
                      maxLength={d.reason === 'size_fit' ? 400 : 500}
                      value={d.comment}
                      {...aria(id + '-comment-error', message(i, 'comment'))}
                      onChange={(e) => patch(i, { comment: e.target.value })}
                    />
                    {errorText(id + '-comment-error', message(i, 'comment'))}
                  </Form.Group>
                  <p id={id + '-photos-label'}>
                    <strong>
                      Photos{why?.photoRequired ? ' (required)' : ' (optional)'}
                    </strong>
                  </p>
                  <PhotoPicker
                    id={id + '-photos'}
                    count={d.photos.length}
                    busy={busy.includes(i)}
                    invalid={Boolean(photoError)}
                    describedBy={`${id}-photos-hint${photoError ? ` ${id}-photos-error` : ''}`}
                    onFiles={(files) => void addPhotos(i, files)}
                  />
                  <span role="alert">
                    {errorText(id + '-photos-error', photoError)}
                  </span>
                  <PhotoThumbs
                    photos={d.photos}
                    onRemove={(n) => {
                      patch(i, { photos: d.photos.filter((_, x) => x !== n) });
                      setPhotoNotes((old) => ({ ...old, [i]: '' }));
                    }}
                  />
                </div>
              );
            })}

          {step === 2 && (
            <>
              {selected.map((i) => {
                const d = draft(i);
                const id = `ret-${i}-resolution`;
                const error = message(i, 'resolution');
                return (
                  <div key={i} className="ret-group">
                    <h3>{order.items[i].title}</h3>
                    <fieldset className="ret-chips">
                      <legend>Refund or replacement</legend>
                      {radio(
                        `res-${i}`,
                        `Refund (${money(refundEstimate(order, order.items[i], d.qty))})`,
                        d.resolution === 'refund',
                        () => patch(i, { resolution: 'refund' }),
                        id,
                        error,
                      )}
                      {canReplace(i) ? (
                        radio(
                          `res-${i}`,
                          'Replacement',
                          d.resolution === 'replacement',
                          () => patch(i, { resolution: 'replacement' }),
                          id,
                          error,
                        )
                      ) : (
                        <p className="ret-note">
                          Replacement is not available for this item. We&apos;ll
                          offer a full refund instead.
                        </p>
                      )}
                      {errorText(id, error)}
                    </fieldset>
                    {wantsPreference(i) && (
                      <Form.Group controlId={`ret-${i}-preference`}>
                        <Form.Label>
                          Preferred size / color (optional)
                        </Form.Label>
                        <Form.Control
                          maxLength={60}
                          value={d.preference}
                          onChange={(e) =>
                            patch(i, { preference: e.target.value })
                          }
                        />
                      </Form.Group>
                    )}
                  </div>
                );
              })}
              {cod &&
                selected.some((i) => draft(i).resolution === 'refund') && (
                  <div className="ret-group">
                    <fieldset className="ret-chips">
                      <legend>Refund method</legend>
                      {radio(
                        'method',
                        'Bank transfer',
                        method === 'bank',
                        () => setMethod('bank'),
                        'ret-method',
                        shared('refundMethod'),
                      )}
                      {radio(
                        'method',
                        'Store credit',
                        method === 'store_credit',
                        () => setMethod('store_credit'),
                        'ret-method',
                        shared('refundMethod'),
                      )}
                      {errorText('ret-method', shared('refundMethod'))}
                    </fieldset>
                    {method === 'bank' && (
                      <>
                        {(
                          ['holder', 'account', 'confirm', 'ifsc'] as const
                        ).map((k) => (
                          <Form.Group
                            key={k}
                            controlId={'ret-bank-' + k}
                            className="mb-2"
                          >
                            <Form.Label>{BANK_LABELS[k]}</Form.Label>
                            <Form.Control
                              value={bank[k]}
                              autoComplete="off"
                              {...aria('ret-bank-error', shared('bank'))}
                              onChange={(e) =>
                                setBank((old) => ({
                                  ...old,
                                  [k]: e.target.value,
                                }))
                              }
                            />
                          </Form.Group>
                        ))}
                        {errorText('ret-bank-error', shared('bank'))}
                      </>
                    )}
                  </div>
                )}
              <fieldset>
                <legend className="h6">Pickup address</legend>
                {places.map((p) => (
                  <label key={p.key} className="ret-addr">
                    <input
                      type="radio"
                      name="pickup"
                      checked={place.key === p.key}
                      onChange={() => setPickupKey(p.key)}
                      {...aria('ret-pickup-error', shared('pickup'))}
                    />
                    <span>
                      <strong>{p.label}</strong>
                      <small>
                        {p.name} · {p.phone}
                      </small>
                      <small>
                        {p.line}, {p.city} {p.pincode}
                      </small>
                    </span>
                  </label>
                ))}
                {errorText('ret-pickup-error', shared('pickup'))}
              </fieldset>
              {addresses &&
                (addresses.length < MAX_ADDRESSES ? (
                  <button
                    type="button"
                    className="ret-btn ret-add mb-3"
                    onClick={() => setAdding(true)}
                  >
                    + Add new address
                  </button>
                ) : (
                  <p className="ret-note">
                    You have {MAX_ADDRESSES} saved addresses, the maximum.
                    Remove one in your profile to add another.
                  </p>
                ))}
              <Form.Group controlId="ret-preferred">
                <Form.Label>Preferred pickup date (optional)</Form.Label>
                <Form.Control
                  type="date"
                  value={preferred}
                  onChange={(e) => setPreferred(e.target.value)}
                />
              </Form.Group>
            </>
          )}

          {step === 3 && (
            <>
              {selected.map((i) => {
                const d = draft(i);
                return (
                  <div key={i} className="ret-group">
                    <h3>
                      {order.items[i].title} × {d.qty}
                    </h3>
                    <p>
                      {whyOf(i)?.label}
                      {inputFor(i).comment && ': ' + inputFor(i).comment}
                      <br />
                      {d.photos.length} photo(s)
                    </p>
                    <p>
                      {d.resolution === 'replacement'
                        ? 'Replacement'
                        : `Estimated refund ${money(refundEstimate(order, order.items[i], d.qty))}`}
                    </p>
                  </div>
                );
              })}
              <p>
                Pickup: {pickup.name}, {pickup.line}, {pickup.city}{' '}
                {pickup.pincode}
                {preferred && ` (preferred date: ${preferred})`}
              </p>
              {cod && refunding.length > 0 && (
                <p>
                  Refund method:{' '}
                  {method === 'bank' ? 'Bank transfer' : 'Store credit'}
                </p>
              )}
              <Form.Check id="ret-terms">
                <Form.Check.Input
                  checked={terms}
                  onChange={(e) => setTerms(e.target.checked)}
                  {...aria('ret-terms-error', shared('terms'))}
                />
                <Form.Check.Label>
                  I accept the <Link href="/refund-policy">refund</Link> and{' '}
                  <Link href="/returns-replacements">returns</Link> policies
                </Form.Check.Label>
              </Form.Check>
              {errorText('ret-terms-error', shared('terms'))}
            </>
          )}
        </section>

        <aside className="cart-card ret-summary" aria-label="Request summary">
          <h2>Summary</h2>
          {selected.length ? (
            <ul>
              {selected.map((i) => (
                <li key={i}>
                  {order.items[i].title} × {draft(i).qty}
                </li>
              ))}
            </ul>
          ) : (
            <p>Select an item to continue</p>
          )}
          {refunding.length > 0 && (
            <p>
              Estimated refund<strong>{money(total)}</strong>
            </p>
          )}
          <button
            type="button"
            className="ret-btn ret-primary"
            onClick={next}
            disabled={busy.length > 0}
          >
            {step === 3 ? 'Submit request' : 'Continue'}
          </button>
          {step > 0 && (
            <button
              type="button"
              className="ret-btn"
              disabled={busy.length > 0}
              onClick={() => {
                setErrors({});
                setStep(step - 1);
              }}
            >
              Back
            </button>
          )}
        </aside>
      </div>

      <Modal
        show={adding}
        onHide={() => setAdding(false)}
        centered
        size="lg"
        scrollable
        className="ret-modal"
        aria-labelledby="address-form-title"
      >
        <Modal.Body>
          <AddressForm
            isFirst={addresses?.length === 0}
            defaultName={order.address.name}
            onCancel={() => setAdding(false)}
            onSubmit={(values: AddressValues) => {
              const id = newAddressId();
              const saved = saveAddress({ ...values, id });
              if (saved) {
                setPickupKey(id);
                setAdding(false);
              }
              return saved;
            }}
          />
        </Modal.Body>
      </Modal>
    </Container>
  );
}