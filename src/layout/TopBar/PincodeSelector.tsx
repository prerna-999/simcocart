"use client";
import { useEffect, useId, useRef, useState } from "react";
import { FiZap, FiChevronDown } from "react-icons/fi";
import type { useDelivery } from "@/components/hooks/useDelivery";
import { lookupAreas, type PostalArea } from "@/lib/postalAreas";
import { PINCODE_REGEX } from "@/lib/Header";

interface Props {
  delivery: ReturnType<typeof useDelivery>;
  onSaved?: () => void;
}

const PincodeSelector = ({ delivery, onSaved }: Props) => {
  const { pincode, area, selectArea, label, location } = delivery;
  const inputId = useId();
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const [matches, setMatches] = useState<PostalArea[]>([]);
  const [choice, setChoice] = useState("");
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [retry, setRetry] = useState(0);
  const selected = choice === "" ? undefined : matches[Number(choice)];
  const first = matches[0];
  const sameDistrict = first && matches.every(item =>
    item.district === first.district && item.state === first.state
  );
  const place = selected ?? (sameDistrict ? first : undefined);
  const summary = place && [
    selected?.area, place.district,
    place.state.toLowerCase().replace(/\b[a-z]/g, char => char.toUpperCase()),
  ].filter(Boolean).join(", ");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  useEffect(() => {
    if (!open || !PINCODE_REGEX.test(value)) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setFailed(false);
    lookupAreas(value, controller.signal).then(results => {
      if (controller.signal.aborted) return;
      setMatches(results);
      const previous = results.findIndex(item => item.area === area?.area &&
        item.district === area.district && item.state === area.state && item.pincode === area.pincode);
      setChoice(results.length === 1 ? "0" : previous >= 0 ? String(previous) : "");
      if (!results.length) setError("Pincode not found. Check the six digits.");
    }).catch(() => {
      if (controller.signal.aborted) return;
      setFailed(true);
      setError("Location data unavailable. Check your connection and retry.");
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [open, value, area, retry]);

  const reset = (pin: string) => {
    setValue(pin);
    setMatches([]);
    setChoice("");
    setFailed(false);
    setError("");
    setLoading(PINCODE_REGEX.test(pin));
  };

  const toggle = () => {
    reset(pincode);
    setOpen((o) => !o);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!PINCODE_REGEX.test(value)) {
      setError("Enter a valid 6-digit pincode");
      return;
    }
    if (loading) return;
    if (failed) {
      setRetry(n => n + 1);
      return;
    }
    if (!selected || selected.pincode !== value) {
      if (matches.length) setError("Choose your area to continue.");
      return;
    }
    selectArea(selected);
    setOpen(false);
    onSaved?.();
  };

  return (
    <div className="pincode-selector" ref={ref}>
      <button type="button" className="location-box" onClick={toggle} aria-expanded={open}>
        <span className="location-text" aria-live="polite">
          <strong className="delivering-to">
            <FiZap className="location-icon" aria-hidden />
            {label}
          </strong>
          <span className="update-location">
            {location}
            <FiChevronDown aria-hidden />
          </span>
        </span>
      </button>

      {open && (
        <form className="pincode-popover" onSubmit={submit} noValidate>
          <label htmlFor={inputId} className="pincode-title">
            Check delivery at your pincode
          </label>
          <div className="pincode-field">
            <input
              id={inputId}
              className={`pincode-input ${error ? "invalid" : ""}`}
              type="text"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              placeholder="6-digit pincode"
              value={value}
              autoComplete="postal-code"
              onChange={e => reset(e.target.value.replace(/\D/g, "").slice(0, 6))}
            />
            <button type="submit" className="pincode-apply" disabled={loading}>
              {failed ? "Retry" : "Apply"}
            </button>
          </div>
          {loading && <p className="pincode-note" role="status">Finding areas…</p>}
          {summary && <p className="pincode-note" role="status">{summary}</p>}
          {matches.length > 1 && matches.length <= 3 && (
            <div className="pincode-areas" role="radiogroup" aria-label="Select your area">
              {matches.map((item, index) => (
                <label key={index} style={{ display: "flex", gap: 6, paddingBlock: 5 }}>
                  <input
                    type="radio"
                    name={inputId}
                    checked={choice === String(index)}
                    onChange={() => { setChoice(String(index)); setError(""); }}
                  />
                  {sameDistrict ? item.area : [item.area, item.district, item.state].join(", ")}
                </label>
              ))}
            </div>
          )}
          {matches.length > 3 && (
            <label className="pincode-areas">
              Select your area
              <select value={choice} onChange={e => { setChoice(e.target.value); setError(""); }}>
                <option value="">Choose an area</option>
                {matches.map((item, index) => (
                  <option value={index} key={index}>
                    {sameDistrict ? item.area : [item.area, item.district, item.state].join(", ")}
                  </option>
                ))}
              </select>
            </label>
          )}
          {error && <span className="pincode-error" role="alert">{error}</span>}
        </form>
      )}
    </div>
  );
};

export default PincodeSelector;
