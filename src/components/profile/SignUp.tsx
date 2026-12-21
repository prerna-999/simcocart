"use client";

import { useState } from "react";
import Link from "next/link";
import { safeNext } from "@/lib/redirect";
import { useRouter } from "next/router";
import { sendOtp, OTP_MOBILE_KEY, OTP_NAME_KEY } from "@/lib/otp";

export default function SignupForm({ onLogin }: { onLogin: () => void }) {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [mobile, setMobile] = useState("");
  const [email, setEmail] = useState("");
  const [agree, setAgree] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const valid = fullName.trim() !== "" && /^[6-9]\d{9}$/.test(mobile) && agree;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    setError("");
    setLoading(true);
    try {
      await sendOtp(mobile);
      sessionStorage.setItem(OTP_MOBILE_KEY, mobile);
      sessionStorage.setItem(OTP_NAME_KEY, fullName.trim());
      sessionStorage.setItem("simcocart_otp_email", email.trim());
      await router.push({ pathname: "/verify-otp", query: { next: safeNext(router.query.next) || "" } });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send OTP. Try again.");
      setLoading(false);
    }
  };

  return (
    <form className="mobile-form" onSubmit={handleSubmit}>
      <div className="form-head">
        <h2>Create account</h2>
      </div>

      {error && <div className="auth-error" role="alert">{error}</div>}

      <div className="field-group">
        <label htmlFor="signup-name">Full name</label>
        <input
          id="signup-name"
          className="plain-input"
          type="text"
          autoComplete="name"
          placeholder="John Doe"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
        />
      </div>

      <div className="field-group">
        <label htmlFor="signup-mobile">Mobile number</label>
        <div className="mobile-field">
          <span className="mobile-field-code">+91</span>
          <input
            id="signup-mobile"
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

      <div className="field-group">
        <label htmlFor="signup-email">Email (optional)</label>
        <input
          id="signup-email"
          className="plain-input"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </div>

      <div className="row-between">
        <label className="remember">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} />
          <span>
            I agree to the <Link href="/terms-and-conditions">Terms</Link> and{" "}
            <Link href="/privacy-policy">Privacy Policy</Link>
          </span>
        </label>
      </div>

      <button type="submit" className="login-btn" disabled={!valid || loading}>
        {loading ? "Sending OTP..." : "Confirm"}
      </button>

      <p className="switch-text">
        Already a member?{" "}
        <button type="button" className="auth-link-btn" onClick={onLogin}>Login</button>
      </p>
    </form>
  );
}
