import { useEffect, useId, useState, type FormEvent } from 'react';
import { MapPin, Truck } from 'lucide-react';
import { useDelivery } from '@/components/hooks/useDelivery';
import { lookupAreas, type PostalArea } from '@/lib/postalAreas';
import { PINCODE_REGEX } from '@/lib/Header';

type Props = { sellerPincode?: string; minutes?: number };

// Demo estimate from how close the two PIN codes are. A configured delivery API takes priority.
function arrival(pin: string, seller: string | undefined, minutes: number | undefined, live: string) {
  if (process.env.NEXT_PUBLIC_DELIVERY_ESTIMATE_URL && /^(\d+ Mins?|Delivery now)/.test(live)) {
    const found = live.match(/^\d+/);
    return found ? 'in about ' + found[0] + ' minutes' : 'right away';
  }
  if (seller?.slice(0, 3) === pin.slice(0, 3)) {
    const time = minutes ?? 1440;
    if (time < 60) return 'in about ' + time + ' minutes';
    if (time < 1440) return 'in about ' + Math.ceil(time / 60) + ' hours';
    return 'in 1–2 days';
  }
  return seller?.slice(0, 2) === pin.slice(0, 2) ? 'in 1–2 days' : 'in 3–7 days';
}

export default function DeliveryCheck({ sellerPincode, minutes }: Props) {
  const id = useId();
  const delivery = useDelivery();
  const [editing, setEditing] = useState(false);
  const [pin, setPin] = useState('');
  const [areas, setAreas] = useState<PostalArea[]>([]);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const chosen = delivery.pincode;

  useEffect(() => setPin(chosen), [chosen]);

  const choose = (area: PostalArea) => {
    delivery.selectArea(area); // also updates the location in the header
    setAreas([]);
    setEditing(false);
  };
  const check = async (event: FormEvent) => {
    event.preventDefault();
    setAreas([]);
    if (!PINCODE_REGEX.test(pin)) return setMessage('Enter a valid 6-digit PIN code.');
    setBusy(true);
    setMessage('');
    try {
      const found = await lookupAreas(pin, new AbortController().signal);
      if (!found.length) setMessage('PIN code not found. Check the six digits.');
      else if (found.length === 1) choose(found[0]);
      else setAreas(found);
    } catch {
      setMessage('Could not load locations. Please try again.');
    }
    setBusy(false);
  };

  return (
    <div className="delivery-check">
      {chosen && !editing ? (
        <>
          <div className="d-flex align-items-start gap-2">
            <MapPin size={18} className="flex-shrink-0 mt-1" aria-hidden />
            <span className="flex-grow-1 text-break">{delivery.location}</span>
            <button type="button" className="btn btn-outline-primary btn-sm delivery-check-change" onClick={() => setEditing(true)}>Change</button>
          </div>
          <p className="d-flex align-items-start gap-2 text-success fw-semibold mt-2 mb-0" aria-live="polite">
            <Truck size={18} className="flex-shrink-0 mt-1" aria-hidden />
            <span>
              {delivery.label === 'Delivery unavailable'
                ? 'Delivery is not available at this location.'
                : 'Can reach your location ' + arrival(chosen, sellerPincode, minutes, delivery.label) + '.'}
            </span>
          </p>
        </>
      ) : (
        <form onSubmit={check} noValidate>
          <label htmlFor={id} className="fw-semibold mb-2">Select your location to see delivery time</label>
          <div className="input-group">
            <input id={id} className="form-control" inputMode="numeric" maxLength={6} placeholder="PIN code"
              value={pin} onChange={(e) => { setPin(e.target.value.replace(/\D/g, '')); setAreas([]); setMessage(''); }} />
            <button type="submit" className="btn btn-outline-primary delivery-check-submit" disabled={busy}>{busy ? 'Checking…' : 'Check'}</button>
          </div>
          {areas.length > 0 && (
            <select className="form-select mt-2" aria-label="Select your area" defaultValue=""
              onChange={(e) => choose(areas[Number(e.target.value)])}>
              <option value="" disabled>Select your area</option>
              {areas.map((area, i) => <option key={area.area + i} value={i}>{area.area}, {area.district}</option>)}
            </select>
          )}
          {message && <p className="text-danger small mt-2 mb-0" role="alert">{message}</p>}
        </form>
      )}
    </div>
  );
}
