import { useEffect, useRef, useState, type FocusEvent, type FormEvent } from 'react';
import { Col, Form, Row } from 'react-bootstrap';
import { lookupAreas } from '@/lib/postalAreas';
import { PINCODE_REGEX } from '@/lib/pincode';
import {
  ADDRESS_LABELS, validateAddress,
  type Address, type AddressField, type AddressLabel, type AddressValues,
} from '@/lib/addresses';

type Props = {
  initial?: Address;
  /** True when no address is saved yet: the new address becomes the default automatically. */
  isFirst: boolean;
  defaultName?: string;
  /** Returns false when the address could not be saved (e.g. storage blocked). */
  onSubmit: (values: AddressValues) => boolean;
  onCancel: () => void;
};

const FIELD_ORDER: AddressField[] = ['name', 'phone', 'line', 'city', 'pincode'];
const STATES = 'Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chhattisgarh,Goa,Gujarat,Haryana,Himachal Pradesh,Jharkhand,Karnataka,Kerala,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal,Andaman and Nicobar Islands,Chandigarh,Dadra and Nagar Haveli and Daman and Diu,Delhi,Jammu and Kashmir,Ladakh,Lakshadweep,Puducherry'.split(',');
const isLabel = (value: string): value is AddressLabel => ADDRESS_LABELS.some(label => label === value);
const digits = (value: string, max: number) => value.replace(/\D/g, '').slice(0, max);
// Autofill can give "+91 98765 43210": drop the country code, keep the 10 digits.
const phoneDigits = (value: string) => digits(value.trim().startsWith('+') ? value.replace(/\D/g, '').replace(/^91/, '') : value, 10);

export default function AddressForm({ initial, defaultName = '', onSubmit, onCancel }: Props) {
  const [values, setValues] = useState<AddressValues>({
    label: initial?.label ?? 'Home',
    name: initial?.name ?? defaultName,
    phone: initial?.phone ?? '',
    line: initial?.line ?? '',
    city: initial?.city ?? '',
    pincode: initial?.pincode ?? '',
    apartment: initial?.apartment ?? '',
    state: initial?.state ?? '',
    email: initial?.email ?? '',
    isDefault: initial?.isDefault ?? false,
  });
  const [touched, setTouched] = useState<Partial<Record<AddressField, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [autoCity, setAutoCity] = useState<string | null>(null);

  const firstField = useRef<HTMLSelectElement>(null);
  const latest = useRef({ city: values.city, autoCity });
  useEffect(() => { latest.current = { city: values.city, autoCity }; });

  // Move focus into the form when it opens.
  useEffect(() => { firstField.current?.focus(); }, []);

  // Optional nicety: a complete PIN code fills the city (district) unless the person typed their own.
  useEffect(() => {
    if (!PINCODE_REGEX.test(values.pincode)) return;
    const controller = new AbortController();
    lookupAreas(values.pincode, controller.signal)
      .then(areas => {
        const district = areas[0]?.district;
        const { city, autoCity: filled } = latest.current;
        if (controller.signal.aborted || !district || (city.trim() && city !== filled)) return;
        setValues(current => ({ ...current, city: district }));
        setAutoCity(district);
      })
      .catch(() => { /* Lookup is only a convenience; the person can type the city. */ });
    return () => controller.abort();
  }, [values.pincode]);

  const errors = validateAddress(values);
  const stateError = submitted && !values.state ? 'Select the state.' : '';
  const emailError = submitted && values.email && !/^\S+@\S+\.\S+$/.test(values.email.trim()) ? 'Enter a valid email address.' : '';
  const shown = (field: AddressField) => (submitted || touched[field] ? errors[field] : undefined);
  const set = <K extends keyof AddressValues>(key: K, value: AddressValues[K]) => setValues(current => ({ ...current, [key]: value }));
  const blur = (field: AddressField) => (_event: FocusEvent) => setTouched(current => ({ ...current, [field]: true }));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError('');
    const firstInvalid = FIELD_ORDER.find(field => errors[field]);
    if (firstInvalid) {
      setSubmitted(true);
      document.getElementById('address-' + firstInvalid)?.focus();
      return;
    }
    const badEmail = !!values.email && !/^\S+@\S+\.\S+$/.test(values.email.trim());
    if (!values.state || badEmail) {
      setSubmitted(true);
      document.getElementById(values.state ? 'address-email' : 'address-state')?.focus();
      return;
    }
    const saved = onSubmit({
      apartment: values.apartment?.trim(),
      state: values.state,
      email: values.email?.trim(),
      label: values.label,
      name: values.name.trim(),
      phone: values.phone.trim(),
      line: values.line.trim(),
      city: values.city.trim(),
      pincode: values.pincode.trim(),
      isDefault: values.isDefault,
    });
    if (!saved) setSaveError('Could not save this address. Please enable browser storage and try again.');
  };

  const errorId = (field: AddressField) => `address-${field}-error`;
  const common = (field: AddressField) => ({
    id: 'address-' + field,
    isInvalid: !!shown(field),
    'aria-describedby': shown(field) ? errorId(field) : undefined,
    onBlur: blur(field),
  });
  const feedback = (field: AddressField) => (
    <Form.Control.Feedback type="invalid" id={errorId(field)}>{shown(field)}</Form.Control.Feedback>
  );

  return (
    <Form noValidate onSubmit={submit} className="cart-card" aria-labelledby="address-form-title">
      <h3 id="address-form-title" className="account-subheading">{initial ? 'Edit address' : 'Add new address'}</h3>
      <Row className="g-3">
        <Col md={6}>
          <Form.Label htmlFor="address-label">Address type</Form.Label>
          <Form.Select
            id="address-label"
            ref={firstField}
            value={values.label}
            onChange={e => { if (isLabel(e.target.value)) set('label', e.target.value); }}
          >
            {ADDRESS_LABELS.map(label => <option key={label} value={label}>{label}</option>)}
          </Form.Select>
        </Col>
        <Col md={6}>
          <Form.Label htmlFor="address-name">Full name</Form.Label>
          <Form.Control {...common('name')} value={values.name} autoComplete="name" onChange={e => set('name', e.target.value)} />
          {feedback('name')}
        </Col>
        <Col md={6}>
          <Form.Label htmlFor="address-phone">Mobile number</Form.Label>
          <Form.Control
            {...common('phone')}
            type="tel"
            inputMode="numeric"
            autoComplete="tel"
            placeholder="10-digit mobile number"
            value={values.phone}
            onChange={e => set('phone', phoneDigits(e.target.value))}
          />
          {feedback('phone')}
        </Col>
        <Col xs={12}>
          <Form.Label htmlFor="address-line">House no., street, area</Form.Label>
          <Form.Control {...common('line')} as="textarea" rows={2} autoComplete="street-address" value={values.line} onChange={e => set('line', e.target.value)} />
          {feedback('line')}
        </Col>
        <Col xs={12}>
          <Form.Label htmlFor="address-apartment">Apartment, suite, unit, etc. (optional)</Form.Label>
          <Form.Control id="address-apartment" autoComplete="address-line2" value={values.apartment} onChange={e => set('apartment', e.target.value)} />
        </Col>
        <Col md={6}>
          <Form.Label htmlFor="address-city">City</Form.Label>
          <Form.Control {...common('city')} autoComplete="address-level2" value={values.city} onChange={e => set('city', e.target.value)} />
          {feedback('city')}
          {autoCity !== null && values.city === autoCity && <Form.Text muted>Filled from your PIN code. You can change it.</Form.Text>}
        </Col>
        <Col md={6}>
          <Form.Label htmlFor="address-state">State</Form.Label>
          <Form.Select id="address-state" autoComplete="address-level1" value={values.state} isInvalid={!!stateError} onChange={e => set('state', e.target.value)}>
            <option value="">Select state</option>
            <optgroup label="States (28)">{STATES.slice(0, 28).map(name => <option key={name}>{name}</option>)}</optgroup><optgroup label="Union Territories (8)">{STATES.slice(28).map(name => <option key={name}>{name}</option>)}</optgroup>
          </Form.Select>
          <Form.Control.Feedback type="invalid">{stateError}</Form.Control.Feedback>
        </Col>
        <Col md={6}>
          <Form.Label htmlFor="address-pincode">PIN code</Form.Label>
          <Form.Control
            {...common('pincode')}
            inputMode="numeric"
            autoComplete="postal-code"
            placeholder="6-digit PIN code"
            value={values.pincode}
            onChange={e => set('pincode', digits(e.target.value, 6))}
          />
          {feedback('pincode')}
        </Col>
        <Col xs={12}>
          <Form.Label htmlFor="address-email">Email address (optional)</Form.Label>
          <Form.Control id="address-email" type="email" autoComplete="email" value={values.email} isInvalid={!!emailError} onChange={e => set('email', e.target.value)} />
          <Form.Control.Feedback type="invalid">{emailError}</Form.Control.Feedback>
        </Col>
      </Row>
      <div role="alert">{saveError && <p className="pincode-error mt-3 mb-0">{saveError}</p>}</div>
      <div className="d-flex flex-wrap gap-3 align-items-center mt-4">
        <button type="submit" className="cart-shop">{initial ? 'Save changes' : 'Save address'}</button>
        <button type="button" className="cart-link" onClick={onCancel}>Cancel</button>
      </div>
    </Form>
  );
}