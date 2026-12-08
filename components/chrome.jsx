"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./icon.jsx";
import { useTrip } from "./trip-context.jsx";

const links = [["/", "grid", "Overview"], ["/import", "spark", "AI import"], ["/people", "people", "Trip settings"]];

export function Header() {
  const pathname = usePathname();
  return <header className="topbar"><a className="skip" href="#content">Skip to content</a><div className="shell nav-shell">
    <Link href="/" className="brand" aria-label="TripTab home"><span className="brand-icon"><Icon name="suitcase" size={21} /></span>TripTab<span className="brand-dot">.</span></Link>
    <nav aria-label="Main navigation">{links.map(([href, icon, name]) => <Link href={href} aria-current={pathname === href ? "page" : undefined} key={href}><Icon name={icon} size={16} />{name}</Link>)}</nav>
    <span className="currency">INR</span>
  </div></header>;
}

export function Footer() {
  const { storageError } = useTrip();
  return <footer className="shell footer">
    <span>TripTab<span className="brand-dot">.</span></span><p>{storageError ? "Browser storage is unavailable or could not be read." : "Your trip is saved in this browser."}</p>
  </footer>;
}

export function Avatar({ person, index = 0 }) {
  const initials = person?.name.trim().split(/\s+/).slice(0, 2).map(part => Array.from(part)[0]).join("").toUpperCase() || "?";
  return <span className={`avatar avatar-${index % 4}`} aria-hidden="true">{initials}</span>;
}
