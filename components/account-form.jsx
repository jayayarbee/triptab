"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "./icon.jsx";

export function AccountForm({ configured, signup = false }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch(signup ? "/api/signup" : "/api/session", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
      });
      const result = await response.json();
      if (!response.ok) return setError(result.error);
      if (!signup || result.signedIn) { window.location.replace("/"); return; }
      setCheckingEmail(true);
      setPassword("");
    } catch { setError("Could not reach TripTab. Try again."); }
    finally { setPending(false); }
  }

  return <section className="owner-login" aria-labelledby="login-title">
    <div className="owner-login-content">
      <img src="/triptab-logo.svg" width="169" height="52" alt="TripTab" />
      <div className="owner-login-heading">
        <h1 id="login-title">{signup ? (checkingEmail ? "Check your email." : "Create an account.") : "Welcome back."}</h1>
        <p>{signup ? (checkingEmail ? "If this is a new account, follow the confirmation link in your inbox and then sign in." : "Start with a sample trip or create a trip of your own.") : "Sign in to your private trip ledger."}</p>
      </div>
      {!configured && <p role="alert" className="notice">Accounts are temporarily unavailable.</p>}
      {!checkingEmail && <form className="owner-login-form" onSubmit={submit} aria-busy={pending}>
        <label className="field">Email<input name="email" type="email" autoComplete="username" placeholder="you@example.com" required value={email} onChange={event => setEmail(event.target.value)} /></label>
        <div className="field">
          <label htmlFor="owner-password">Password</label>
          <div className="owner-password">
            <input id="owner-password" name="password" type={showPassword ? "text" : "password"} autoComplete={signup ? "new-password" : "current-password"} minLength={signup ? 8 : undefined} maxLength={signup ? 72 : 256} required value={password} onChange={event => setPassword(event.target.value)} />
            <button type="button" onClick={() => setShowPassword(current => !current)} aria-controls="owner-password">{showPassword ? "Hide" : "Show"}</button>
          </div>
          {signup && <span className="hint">Use at least 8 characters.</span>}
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button primary owner-submit" disabled={pending || !configured}>{signup ? (pending ? "Creating account…" : "Create account") : (pending ? "Signing in…" : "Sign in")}<Icon name="arrow" size={18} /></button>
      </form>}
      <p className="hint mt-4">{signup ? <>Already registered? <Link className="underline" href="/login">Sign in</Link></> : <>New to TripTab? <Link className="underline" href="/signup">Create an account</Link></>}</p>
    </div>
    <div className="owner-login-photo" aria-hidden="true" />
  </section>;
}
