import { useRef, useState } from 'react';
import { Alert, Badge, Modal } from 'react-bootstrap';
import { useAddresses } from '@/components/hooks/useAddresses';
import {
  MAX_ADDRESSES, deleteAddress, newAddressId, saveAddress, setDefaultAddress,
  type Address, type AddressValues,
} from '@/lib/addresses';
import AddressForm from './AddressForm';

type FormState = { address?: Address } | null; // { } = add new, { address } = edit, null = closed

export default function Addresses({ userName }: { userName?: string }) {
  const addresses = useAddresses();
  const [form, setForm] = useState<FormState>(null);
  const [pendingDelete, setPendingDelete] = useState<Address | null>(null);
  const [showDelete, setShowDelete] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);

  if (!addresses) return null; // Not read from localStorage yet: avoids a hydration mismatch.

  const atLimit = addresses.length >= MAX_ADDRESSES;
  const storageError = 'Could not update your addresses. Please enable browser storage.';
  const report = (ok: boolean, success: string) => { setMessage(ok ? success : ''); setError(ok ? '' : storageError); return ok; };
  const closeForm = () => { setForm(null); heading.current?.focus(); };

  const openForm = (next: FormState) => { setMessage(''); setError(''); setForm(next); };

  const submit = (values: AddressValues): boolean => {
    const editing = form?.address;
    const ok = saveAddress({ ...values, id: editing?.id ?? newAddressId() });
    if (!ok) return false;
    report(true, editing ? 'Address updated.' : 'Address added.');
    closeForm();
    return true;
  };

  const askDelete = (address: Address) => { setPendingDelete(address); setShowDelete(true); };
  const confirmDelete = () => {
    setShowDelete(false);
    if (!pendingDelete) return;
    report(deleteAddress(pendingDelete.id), 'Address deleted.');
    if (form?.address?.id === pendingDelete.id) setForm(null); // The address being edited is gone.
  };

  const addButton = (label: string) => (
    <button type="button" className="cart-add" disabled={atLimit || !!form} aria-describedby={atLimit ? 'address-limit' : undefined} onClick={() => openForm({})}>
      + {label}
    </button>
  );

  return (
    <section aria-labelledby="addresses-heading">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <h2 id="addresses-heading" ref={heading} tabIndex={-1} className="account-heading mb-0">Saved addresses</h2>
        {addresses.length > 0 && addButton('Add new address')}
      </div>

      <div role="status">
        {message && <Alert variant="success" className="py-2">{message}</Alert>}
      </div>
      {error && <Alert variant="danger" className="py-2" role="alert">{error}</Alert>}
      {atLimit && (
        <p id="address-limit" className="text-muted">
          You have reached the limit of {MAX_ADDRESSES} saved addresses. Delete one to add another.
        </p>
      )}

      {form && (
        <AddressForm
          key={form.address?.id ?? 'new'}
          initial={form.address}
          isFirst={addresses.length === 0}
          defaultName={userName}
          onSubmit={submit}
          onCancel={closeForm}
        />
      )}

      {!addresses.length && !form && (
        <div className="cart-card text-center py-5">
          <p className="mb-3">You have no saved addresses yet. Add one to check out faster.</p>
          {addButton('Add your first address')}
        </div>
      )}

      {addresses.map(address => (
        <article key={address.id} className="cart-card account-address text-break">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
            <Badge bg="secondary">{address.label}</Badge>
            {address.isDefault && <Badge bg="success">Default</Badge>}
          </div>
          <p className="mb-1"><strong>{address.name}</strong></p>
          <p className="mb-1">{address.phone}</p>
          <p className="mb-3">{address.line}, {address.city} – {address.pincode}</p>
          <div className="d-flex flex-wrap gap-2">
            <button type="button" className="btn btn-outline-secondary btn-sm" aria-label={`Edit ${address.label} address for ${address.name}`}
              onClick={() => openForm({ address })}>Edit</button>
            <button type="button" className="btn btn-outline-danger btn-sm" aria-label={`Delete ${address.label} address for ${address.name}`}
              onClick={() => askDelete(address)}>Delete</button>
            {!address.isDefault && (
              <button type="button" className="btn btn-outline-secondary btn-sm" aria-label={`Set ${address.label} address for ${address.name} as default`}
                onClick={() => report(setDefaultAddress(address.id), 'Default address updated.')}>Set as default</button>
            )}
          </div>
        </article>
      ))}

      <Modal show={showDelete} onHide={() => setShowDelete(false)} onExited={() => setPendingDelete(null)} centered aria-labelledby="delete-address-title">
        <Modal.Header closeButton>
          <Modal.Title id="delete-address-title" as="h2" className="fs-5">Delete this address?</Modal.Title>
        </Modal.Header>
        <Modal.Body className="text-break">
          {pendingDelete && (
            <>
              <p className="mb-2"><strong>{pendingDelete.label}</strong>: {pendingDelete.name}, {pendingDelete.line}, {pendingDelete.city} – {pendingDelete.pincode}</p>
              <p className="mb-0">
                This cannot be undone.
                {pendingDelete.isDefault && addresses.length > 1 && ' Your first remaining address will become the default.'}
              </p>
            </>
          )}
        </Modal.Body>
        <Modal.Footer>
          <button type="button" className="btn btn-outline-secondary" onClick={() => setShowDelete(false)}>Cancel</button>
          <button type="button" className="btn btn-danger" onClick={confirmDelete}>Delete</button>
        </Modal.Footer>
      </Modal>
    </section>
  );
}
