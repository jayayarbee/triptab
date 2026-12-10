"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Icon } from "./icon.jsx";
import { useTrip } from "./trip-context.jsx";

const workspaceLinks = [["/", "grid", "Trips"], ["/settings", "people", "Settings"]];
const tripLinks = [["/trip", "receipt", "Ledger"], ["/trip/import", "spark", "AI import"], ["/trip/people", "people", "Trip settings"]];

function Navigation({ links, label, className }) {
  const pathname = usePathname();
  return <nav aria-label={label} className={className}>{links.map(([href, icon, name]) => (
    <Link key={href} href={href} aria-current={pathname === href ? "page" : undefined}><Icon name={icon} size={16} />{name}</Link>
  ))}</nav>;
}

export function Header() {
  return <header className="topbar"><a className="skip" href="#content">Skip to content</a><div className="shell nav-shell">
    <Link href="/" aria-label="TripTab home"><img src="/triptab-logo.svg" width="130" height="40" alt="TripTab" /></Link>
    <Navigation links={workspaceLinks} label="Main navigation" />
  </div></header>;
}

export function TripNavigation({ name }) {
  return <div className="trip-navigation"><Link className="back-link" href="/"><Icon name="back" size={16} /> All trips</Link>
    <p className="trip-navigation-name">{name}</p>
    <Navigation links={tripLinks} label="Trip navigation" />
  </div>;
}

export function SignOut() {
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  async function signOut() {
    setError("");
    setPending(true);
    try {
      const response = await fetch("/api/session", { method: "DELETE" });
      if (!response.ok) throw new Error();
      try { sessionStorage.removeItem("triptab.current"); } catch { /* Sign-out still clears the session cookie. */ }
      window.location.assign("/login");
    } catch {
      setError("Could not sign out. Try again.");
      setPending(false);
    }
  }
  return <div><button className="button secondary" type="button" disabled={pending} onClick={signOut}>{pending ? "Signing out..." : "Sign out"}</button>
    {error && <p className="error" role="alert">{error}</p>}</div>;
}

export function Footer() {
  const { storageError, saving } = useTrip();
  return <footer className="shell footer"><span>TripTab<span className="brand-dot">.</span></span><p role="status">{storageError || (saving ? "Saving…" : "Private workspace")}</p></footer>;
}

export function Avatar({ person, index = 0 }) {
  const initials = person?.name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("").toUpperCase() || "?";
  return <span className={"avatar avatar-" + index % 4} aria-hidden="true">{initials}</span>;
}
