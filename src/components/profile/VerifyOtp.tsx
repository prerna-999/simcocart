"use client";

import { PageSkeleton } from "@/components/feedback";
import { useCallback, useEffect, useRef, useState } from "react";
import type { ClipboardEvent, FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/router";
import { Container, Row, Col, Spinner } from "react-bootstrap";
import {
  sendOtp, verifyOtp, readOtpState, maskMobile, formatCountdown, OtpError, OTP_MOBILE_KEY, OTP_NAME_KEY,
  OTP_LENGTH, MAX_ATTEMPTS, MAX_RESENDS, RESEND_LOCK_MS,
} from "@/lib/otp";
import type { OtpErrorCode, OtpState } from "@/lib/otp";
import { safeNext } from "@/lib/redirect";
import { setUserName, readUserName } from "@/lib/Header";

const EMPTY: OtpState = { sentAt: 0, resendAvailableAt: 0, resendCount: 0, attempts: 0, lockedUntil: 0 };

export default function VerifyOtp() {
  const router = useRouter();
  const next = safeNext(router.query.next);
  const login = { pathname: "/profile", query: next ? { next } : {} };
  const input = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  const checked = useRef(false);
  const wasWaiting = useRef(false);
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [state, setState] = useState<OtpState>(EMPTY);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState<"" | "verify" | "resend" | "redirect">("");
  const [error, setError] = useState<OtpErrorCode | "">("");
  const [status, setStatus] = useState("");
  const [fallback, setFallback] = useState("");

  const refresh = useCallback(() => { setState(readOtpState()); setNow(Date.now()); }, []);

  useEffect(() => {
    if (!router.isReady || checked.current) return;
    checked.current = true;
    if (readUserName()) { router.replace(next || "/profile"); return; }
    let saved = "";
    try { saved = sessionStorage.getItem(OTP_MOBILE_KEY) ?? ""; } catch { /* storage blocked */ }
    if (!saved) { router.replace(login); return; }
    setMobile(saved);
    refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady]);

  // Countdowns come from stored deadlines, so refresh and background tabs stay correct.
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  const lockLeft = Math.max(0, state.lockedUntil - now);
  const limitLeft = state.resendCount >= MAX_RESENDS ? Math.max(0, state.sentAt + RESEND_LOCK_MS - now) : 0;
  const waitLeft = error === "expired" ? 0 : Math.max(0, state.resendAvailableAt - now);
  const locked = lockLeft > 0;

  useEffect(() => {
    if (waitLeft > 0) wasWaiting.current = true;
    else if (wasWaiting.current) { wasWaiting.current = false; setStatus("You can resend the OTP now"); }
  }, [waitLeft]);

  useEffect(() => {
    if (!mobile || locked || busy) return;
    setError(code => code === "too_many_attempts" ? "" : code);
    input.current?.focus();
  }, [mobile, locked, busy]);

  const verify = async (code: string) => {
    if (lock.current || locked || code.length !== OTP_LENGTH) return;
    lock.current = true;
    setBusy("verify"); setError(""); setStatus("");
    let name = "Shopper";
    let email = "";
    try {
      name = sessionStorage.getItem(OTP_NAME_KEY) || name;
      email = sessionStorage.getItem("simcocart_otp_email") || "";
    } catch { /* storage blocked */ }
    try {
      await verifyOtp(mobile, code);
    } catch (err) {
      setError(err instanceof OtpError ? err.code : "network");
      refresh(); setBusy(""); lock.current = false;
      return;
    }
    try { sessionStorage.removeItem(OTP_MOBILE_KEY); sessionStorage.removeItem(OTP_NAME_KEY); sessionStorage.removeItem("simcocart_otp_email"); } catch { /* storage blocked */ }
    setBusy("redirect");
    setUserName(name, email, mobile);
    try { await router.replace(next || "/profile"); } catch { setFallback(next || "/profile"); }
  };

  const change = (value: string) => {
    const code = value.replace(/\D/g, "").slice(0, OTP_LENGTH);
    setOtp(code);
    setError(current => current === "too_many_attempts" ? current : "");
    if (code.length === OTP_LENGTH && code !== otp) verify(code);
  };
  const paste = (event: ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    change(event.clipboardData.getData("text"));
  };

  const resend = async () => {
    setBusy("resend"); setStatus("");
    try {
      await sendOtp(mobile);
      setOtp(""); setError("");
      setStatus(`A new OTP has been sent to +91 ${maskMobile(mobile)}`);
    } catch (err) {
      setError(err instanceof OtpError ? err.code : "network");
    }
    refresh(); setBusy(""); input.current?.focus();
  };

  const submit = (event: FormEvent) => { event.preventDefault(); verify(otp); };

  if (!mobile) return <PageSkeleton label="Loading verification…" />;

  const left = MAX_ATTEMPTS - state.attempts;
  const message = locked ? "Too many wrong attempts." :
    error === "invalid" ? `That code is incorrect. You have ${left} ${left === 1 ? "attempt" : "attempts"} left.` :
    error === "expired" ? "This OTP has expired. Request a new one." :
    error === "network" ? (busy ? "" : "Something went wrong. Please try again.") : "";

  return (
    <section className="auth-section">
      <Container>
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={8} lg={5} xl={4}>
            <div className="auth-card">
              <form className="auth-card-body otp-body mobile-form" onSubmit={submit} noValidate>
                <div className="form-head">
                  <h2>Verify OTP</h2>
                  <p>Enter the 6-digit code sent to +91 {maskMobile(mobile)}. <Link href={login}>Change number</Link></p>
                </div>

                {message && (
                  <div className="auth-error" role="alert" id="otp-error">
                    {message}{locked && <span aria-hidden="true"> Try again in {formatCountdown(lockLeft)}.</span>}
                  </div>
                )}

                <div className="field-group">
                  <label htmlFor="login-otp">OTP</label>
                  <div className={"auth-otp" + (message ? " is-invalid" : "")}>
                    <input ref={input} id="login-otp" className="auth-otp-input" type="text" inputMode="numeric"
                      autoComplete="one-time-code" maxLength={OTP_LENGTH} pattern="\d{6}" value={otp}
                      disabled={locked} readOnly={!!busy} aria-invalid={!!message || undefined}
                      aria-describedby={message ? "otp-error" : undefined}
                      onChange={event => change(event.target.value)} onPaste={paste} />
                    {Array.from({ length: OTP_LENGTH }, (_, i) => (
                      <span key={i} aria-hidden="true" className={"auth-otp-cell" + (i === Math.min(otp.length, OTP_LENGTH - 1) ? " is-current" : "")}>
                        {otp[i] ?? ""}
                      </span>
                    ))}
                  </div>
                  {process.env.NODE_ENV !== "production" && <small className="auth-timer">Demo: use 123456</small>}
                </div>

                <button type="submit" className="login-btn" disabled={otp.length !== OTP_LENGTH || !!busy || locked}>
                  {(busy === "verify" || busy === "redirect") && <Spinner size="sm" aria-hidden="true" className="me-2" />}
                  {busy === "redirect" ? "Verified. Redirecting..." : busy === "verify" ? "Verifying..." : "Verify and login"}
                </button>
                {fallback && <div className="auth-error" role="alert">We could not open the page. <Link href={fallback}>Continue</Link></div>}

                <p role="status" className="auth-status">{status}</p>
                <p className="switch-text auth-timer">
                  {limitLeft > 0 ? `You have reached the resend limit. Try again in ${formatCountdown(limitLeft)} or change your number.`
                    : waitLeft > 0 ? <span aria-hidden="true">Resend OTP in {formatCountdown(waitLeft)}</span>
                    : <button type="button" className="auth-link-btn auth-resend" disabled={!!busy} onClick={resend}>{busy === "resend" ? "Sending..." : "Resend OTP"}</button>}
                </p>
              </form>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
}
