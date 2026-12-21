"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { safeNext } from "@/lib/redirect";
import { useRouter } from "next/router";
import { sendOtp, OTP_MOBILE_KEY, OTP_NAME_KEY, REMEMBER_MOBILE_KEY } from "@/lib/otp";

export default function LoginForm({ onRegister }: { onRegister: () => void }) {
  const router = useRouter();
  const [mobile, setMobile] = useState("");
  const [remember, setRemember] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const valid = /^[6-9]\d{9}$/.test(mobile);

  useEffect(() => {
    const saved = localStorage.getItem(REMEMBER_MOBILE_KEY);
    if (saved) {
      setMobile(saved);
      setRemember(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setError("");
    setLoading(true);
    try {
      await sendOtp(mobile);
      if (remember) localStorage.setItem(REMEMBER_MOBILE_KEY, mobile);
      else localStorage.removeItem(REMEMBER_MOBILE_KEY);
      sessionStorage.setItem(OTP_MOBILE_KEY, mobile);
      sessionStorage.removeItem(OTP_NAME_KEY);
      sessionStorage.removeItem("simcocart_otp_email");
      await router.push({ pathname: "/verify-otp", query: { next: safeNext(router.query.next) || "" } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP. Try again.");
      setLoading(false);
    }
  };

  return (
    <form className="mobile-form" onSubmit={handleSubmit}>
      <div className="form-head">
        <h2>Welcome back</h2>
      </div>

      {error && <div className="auth-error" role="alert">{error}</div>}

      <div className="field-group">
        <label htmlFor="login-mobile">Mobile number</label>
        <div className="mobile-field">
          <span className="mobile-field-code">+91</span>
          <input
            id="login-mobile"
            type="tel"
            inputMode="numeric"
            autoComplete="tel-national"
            placeholder="10-digit number"
            value={mobile}
            onChange={(e) => {
              let digits = e.target.value.replace(/\D/g, "");
              if (digits.length > 10) digits = digits.replace(/^(91|0)/, "");
              setMobile(digits.slice(0, 10));
            }}
          />
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <rect x="6" y="2" width="12" height="20" rx="2" />
            <path d="M11 18h2" />
          </svg>
        </div>
      </div>

      <div className="row-between">
        <label className="remember">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
          Remember me
        </label>
      </div>

      <button type="submit" className="login-btn" disabled={!valid || loading}>
        {loading ? "Sending OTP..." : "Login"}
      </button>

      <p className="auth-legal">
        By continuing you agree to our <Link href="/terms-and-conditions">Terms &amp; Conditions</Link> and{" "}
        <Link href="/privacy-policy">Privacy Policy</Link>.
      </p>

      <p className="switch-text">
        Not a member?{" "}
        <button type="button" className="auth-link-btn" onClick={onRegister}>Register now</button>
      </p>
    </form>
  );
}
