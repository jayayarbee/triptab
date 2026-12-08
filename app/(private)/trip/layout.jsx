"use client";

import Link from "next/link";
import { TripNavigation } from "../../../components/chrome.jsx";
import { useTrip } from "../../../components/trip-context.jsx";

export default function TripLayout({ children }) {
  const { trip, ready, storageError } = useTrip();
  if (!ready) return <p role="status">{storageError || "Loading tripâ€¦"}</p>;
  if (!trip) return <div className="panel content-panel"><p>Select a trip before opening its ledger.</p><Link className="button secondary" href="/">Your trips</Link></div>;
  return <div key={trip.id}><TripNavigation name={trip.name} />{children}</div>;
}
