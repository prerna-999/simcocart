"use client";

import { useState } from "react";
import { Container, Row, Col } from "react-bootstrap";
import LoginForm from "./Login";
import SignupForm from "./SignUp";

type AuthMode = "login" | "signup";

export default function AuthPage({ defaultMode = "login" }: { defaultMode?: AuthMode }) {
  const [mode, setMode] = useState<AuthMode>(defaultMode);

  return (
    <section className="auth-section">
      <Container>
        <Row className="justify-content-center">
          <Col xs={12} sm={10} md={8} lg={5} xl={4}>
            <div className="auth-card">
              <div className="auth-card-body">
                {mode === "login" ? (
                  <LoginForm onRegister={() => setMode("signup")} />
                ) : (
                  <SignupForm onLogin={() => setMode("login")} />
                )}
              </div>

              <div className="auth-trust-line">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6l8-4z" />
                </svg>
                <span>256-bit SSL secured</span>
              </div>
            </div>
          </Col>
        </Row>
      </Container>
    </section>
  );
}
