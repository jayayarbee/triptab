"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { getBalances, money } from "../lib/trip.js";
import { currencies } from "../lib/currencies.js";
import { useTrip } from "./trip-context.jsx";
import { Icon } from "./icon.jsx";

export function TripOptions({ value, onChange, currencyLocked }) {
  function change(key, next) { onChange({ ...value, [key]: next }); }
  return <div className="fields-grid">
    <label className="field field-wide">Trip name<input required maxLength={64} value={value.name} onChange={event => change("name", event.target.value)} /></label>
    <label className="field">Status<select value={value.status} onChange={event => change("status", event.target.value)}>{["Planned", "Active", "Completed"].map(status => <option key={status}>{status}</option>)}</select></label>
    <label className="field">Base currency<select disabled={currencyLocked} value={value.currency} onChange={event => change("currency", event.target.value)}>{currencies.map(currency => <option key={currency}>{currency}</option>)}</select></label>
    <label className="field">Start date<input type="date" max={value.end || undefined} value={value.start || ""} onChange={event => change("start", event.target.value)} /></label>
    <label className="field">End date<input type="date" min={value.start || undefined} value={value.end || ""} onChange={event => change("end", event.target.value)} /></label>
    {currencyLocked && <p className="hint field-wide">The base currency is fixed once expenses or repayments are recorded.</p>}
  </div>;
}

export function TripList() {
  const { trips, ready, saving, storageError, createTrip, selectTrip } = useTrip();
  const [draft, setDraft] = useState(null);
  const router = useRouter();
  const active = trips.filter(trip => trip.status === "Active").length;
  const completed = trips.filter(trip => trip.status === "Completed").length;
  const count = trips.reduce((sum, trip) => sum + trip.expenses.length, 0);
  return <>
    <div className="overview-actions page-heading"><div><h1>Your trips</h1><p>Open a trip to track expenses and settle up.</p></div><button className="button primary" disabled={!ready} onClick={() => setDraft({ name: "", status: "Planned", currency: "INR" })}><Icon name="plus" /> New trip</button></div>
    <div className="metric-grid">{[["Active trips", active], ["Completed trips", completed], ["Expenses recorded", count]].map(([label, value]) => <div className="metric panel" key={label}><div><p className="metric-label">{label}</p><p className="metric-value">{value}</p></div></div>)}</div>
    {storageError && <p className="error" role="alert">{storageError}</p>}
    {!ready && !storageError && <p role="status">Loading trips…</p>}
    {draft && <form className="panel content-panel stack mb-4" onSubmit={async event => {
      event.preventDefault();
      if (draft.name.trim() && await createTrip({ ...draft, name: draft.name.trim() })) router.push("/trip/people");
    }}><h2>New trip</h2><TripOptions value={draft} onChange={setDraft} /><div className="flex gap-2"><button className="button primary" disabled={saving || !draft.name.trim()}>Create trip</button><button className="button secondary" type="button" onClick={() => setDraft(null)}>Cancel</button></div></form>}
    <div className="trip-list">{trips.map(trip => {
      const spent = trip.expenses.reduce((sum, expense) => sum + expense.amount, 0);
      const unsettled = getBalances(trip.people, trip.expenses, trip.settlements).reduce((sum, person) => sum + Math.max(person.net, 0), 0);
      return <Link href="/trip" onClick={() => selectTrip(trip.id)} key={trip.id} className="panel content-panel trip-card">
        {trip.sample && <div className="trip-card-image" />}
        <div className="flex justify-between gap-3"><h2>{trip.name}</h2><span className="hint">{trip.status}</span></div>
        <p className="hint">{trip.people.length} travelers · {trip.expenses.length} expenses{trip.start ? " · " + trip.start : ""}</p>
        <div className="trip-card-totals"><div><span>Spent</span><strong>{money(spent, trip.currency)}</strong></div><div><span>To settle</span><strong>{money(unsettled, trip.currency)}</strong></div><Icon name="arrow" /></div>
      </Link>;
    })}</div>
  </>;
}
