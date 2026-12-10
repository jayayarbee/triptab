"use client";

import { useState } from "react";
import Link from "next/link";
import { Icon } from "./icon.jsx";

export function OwnerLogin({ configured }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({email, password}) });
      if (response.ok) { window.location.assign("/"); return; }
      setError((await response.json()).error);
    } catch { setError("Could not reach TripTab. Try again."); }
    finally { setPending(false); }
  }

  return <section className="owner-login" aria-labelledby="login-title">
    <div className="owner-login-content">
      <img src="/triptab-logo.svg" width="169" height="52" alt="TripTab" />
      <div className="owner-login-heading">
        <h1 id="login-title">Welcome back.</h1>
        <p>Sign in to your private trip ledger.</p>
      </div>
      {!configured && <p className="notice">Owner access needs Supabase configuration.</p>}
      <form className="owner-login-form" onSubmit={submit} aria-busy={pending}>
        <label className="field">Email<input name="email" type="email" autoComplete="username" placeholder="you@example.com" required value={email} onChange={event => setEmail(event.target.value)} /></label>
        <div className="field">
          <label htmlFor="owner-password">Password</label>
          <div className="owner-password">
            <input id="owner-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} />
            <button type="button" onClick={() => setShowPassword(current => !current)} aria-controls="owner-password">{showPassword ? "Hide" : "Show"}</button>
          </div>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button primary owner-submit" disabled={pending || !configured}>{pending ? "Signing in…" : "Sign in"}<Icon name="arrow" size={18} /></button>
      </form>
      <Link className="button secondary mt-4" href="/demo">Try the interactive demo<Icon name="arrow" size={17} /></Link>
    </div>
    <div className="owner-login-photo" aria-hidden="true" />
  </section>;
}
