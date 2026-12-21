import { useEffect, useState } from "react";

export function PageSkeleton({ label }: { label: string }) {
  return (
    <div className="fb-skeleton" aria-busy="true">
      <span className="visually-hidden" role="status">{label}</span>
      {[0, 1, 2, 3].map(i => <div key={i} className="fb-line" aria-hidden="true" />)}
    </div>
  );
}

export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent("sc-toast", { detail: message }));
}

export function ToastHost() {
  const [message, setMessage] = useState("");
  useEffect(() => {
    const show = (e: Event) => setMessage((e as CustomEvent<string>).detail);
    window.addEventListener("sc-toast", show);
    return () => window.removeEventListener("sc-toast", show);
  }, []);
  return (
    <div className="fb-toasts" role="alert">
      {message && (
        <div className="fb-toast">
          {message}
          <button type="button" aria-label="Dismiss message" onClick={() => setMessage("")}>×</button>
        </div>
      )}
    </div>
  );
}
