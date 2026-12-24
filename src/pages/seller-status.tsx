import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";

const API =
  process.env.NEXT_PUBLIC_SELLER_REGISTER_URL?.trim() ||
  (process.env.NODE_ENV !== "production" ? "/api/seller-register" : undefined);

const VIEWS = {
  pending: {
    title: "Your request is registered",
    text: "Approval is pending. We will contact you after reviewing it.",
  },
  approved: {
    title: "Your request is approved",
    text: "You can now start selling on SimcoCart.",
  },
  rejected: {
    title: "Your request was not approved",
    text: "Please contact support for details.",
  },
};
type Status = keyof typeof VIEWS;
type Request = { name?: string; plan?: string; mobile: string };

export default function SellerStatus() {
  const [request, setRequest] = useState<Request | null>(null);
  const [mobile, setMobile] = useState("");
  const [status, setStatus] = useState<Status | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const check = async (number: string) => {
    setMessage("");
    if (!API)
      return setMessage(
        "Status check is not set up yet. Please try again later.",
      );
    setBusy(true);
    try {
      const response = await fetch(
        `${API}?mobile=${encodeURIComponent(number)}`,
        { cache: "no-store" },
      );
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Object.keys(VIEWS).includes(data.status)) throw new Error();
      setStatus(data.status);
    } catch {
      setStatus(null);
      setMessage("Could not check the status. Please try again.");
    }
    setBusy(false);
  };

  useEffect(() => {
    try {
      const saved: Request | null = JSON.parse(
        localStorage.getItem("seller-request") ?? "null",
      );
      if (saved?.mobile) {
        setRequest(saved);
        setMobile(saved.mobile);
        check(saved.mobile);
      }
    } catch {}
  }, []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!/^[6-9]\d{9}$/.test(mobile))
      return setMessage("Enter a 10-digit mobile number.");
    if (mobile !== request?.mobile) setRequest({ mobile });
    check(mobile);
  };

  const step = status === "approved" ? 2 : 1;

  return (
    <div className="seller-status">
      <div className="seller-status-card">
        <header className={"seller-status-head " + (status ?? "")}>
          {status && <span className="seller-status-badge">{status}</span>}
          <h1>{status ? VIEWS[status].title : "Check your seller request"}</h1>
          <p role="status">
            {status
              ? VIEWS[status].text
              : "Enter the mobile number you registered with."}
          </p>
        </header>

        <div className="seller-status-body">
          {status && status !== "rejected" && (
            <ol className="seller-status-steps">
              {["Request sent", "Approval", "Start selling"].map((label, i) => (
                <li
                  key={label}
                  className={i < step ? "done" : i === step ? "current" : ""}
                >
                  <span aria-hidden>{i < step ? "✓" : i + 1}</span>
                  {label}
                </li>
              ))}
            </ol>
          )}

          {status && request && (
            <dl className="seller-status-details">
              {request.name && (
                <div>
                  <dt>Name</dt>
                  <dd>{request.name}</dd>
                </div>
              )}
              {request.plan && (
                <div>
                  <dt>Plan</dt>
                  <dd>{request.plan}</dd>
                </div>
              )}
              <div>
                <dt>Mobile</dt>
                <dd>{request.mobile}</dd>
              </div>
            </dl>
          )}

          <form onSubmit={submit} noValidate>
            <input
              className="form-control"
              type="tel"
              aria-label="Mobile number"
              placeholder="Mobile number"
              maxLength={10}
              value={mobile}
              onChange={(e) => {
                setMobile(e.target.value);
                setStatus(null);
                setMessage("");
              }}
            />
            <button className="seller-status-btn" disabled={busy}>
              {busy ? "Checking…" : "Check status"}
            </button>
          </form>
          {message && (
            <p className="text-danger small mt-2 mb-0" role="alert">
              {message}
            </p>
          )}
        </div>
      </div>
      <Link href="/sell">Back to Sell page</Link>
    </div>
  );
}