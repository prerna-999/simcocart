"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { safeNext } from "@/lib/redirect";
import { useRouter } from "next/router";
import { Container, Row, Col } from "react-bootstrap";
import { sendOtp, verifyOtp, OTP_MOBILE_KEY, OTP_NAME_KEY } from "@/lib/otp";
import { setUserName } from "@/lib/Header";

export default function VerifyOtp() {
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [otp, setOtp] = useState("");
  const [seconds, setSeconds] = useState(30);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const saved = sessionStorage.getItem(OTP_MOBILE_KEY);
    if (saved) setMobile(saved);
    else if (router.isReady) router.replace({ pathname: "/profile", query: { next: safeNext(router.query.next) || "" } });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router.isReady, router.query.next, router]);

  useEffect(() => {
    if (seconds <= 0) return;
    const timer = setTimeout(() => setSeconds((s) => s - 1), 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await verifyOtp(mobile, otp);
      setUserName(sessionStorage.getItem(OTP_NAME_KEY) || "Shopper");
      await router.replace(safeNext(router.query.next) || "/profile");
      sessionStorage.removeItem(OTP_MOBILE_KEY);
      sessionStorage.removeItem(OTP_NAME_KEY);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed. Try again.");
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError("");
    setOtp("");
    try {
      await sendOtp(mobile);
      setSeconds(30);
    } catch {
      setError("Could not resend OTP. Try again.");
    }
  };

  if (!mobile) return null;

  return (
    <section className="auth-section">
      <Container>
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={8} lg={5} xl={4}>
            <div className="auth-card">
              <form className="auth-card-body otp-body mobile-form" onSubmit={handleSubmit}>
                <div className="form-head">
                  <h2>Verify OTP</h2>
                  <p>
                    Enter the 6-digit code sent to +91 {mobile}. <Link href={{ pathname: "/profile", query: { next: safeNext(router.query.next) || "" } }}>Change number</Link>
                  </p>
                </div>

                {error && <div className="auth-error" role="alert">{error}</div>}

                <div className="field-group">
                  <label htmlFor="login-otp">OTP</label>
                  <input
                    id="login-otp"
                    className="otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                  />
                </div>

                <button type="submit" className="login-btn" disabled={otp.length !== 6 || loading}>
                  {loading ? "Verifying..." : "Verify and login"}
                </button>

                <p className="switch-text">
                  {seconds > 0 ? (
                    `Resend OTP in ${seconds}s`
                  ) : (
                    <button type="button" className="auth-link-btn" onClick={handleResend}>Resend OTP</button>
                  )}
                </p>
              </form>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
}
