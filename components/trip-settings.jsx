"use client";

import Link from "next/link";
import { useState } from "react";
import { maxPeople, referencesTraveler } from "../lib/trip.js";
import { Avatar } from "./chrome.jsx";
import { Icon } from "./icon.jsx";
import { useTrip } from "./trip-context.jsx";
import { TripOptions } from "./trip-list.jsx";

export function TripSettings() {
  const { trip, saving, storageError, saveTrip, savePerson, removePerson } = useTrip();
  const [details, setDetails] = useState(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  function clear() { setName(""); setEditing(null); setError(""); }

  async function submitTraveler(event) {
    event.preventDefault();
    const clean = name.trim();
    if (!clean) return setError("Enter a traveler name.");
    if (trip.people.some(person => person.id !== editing && person.name.toLowerCase() === clean.toLowerCase())) return setError("A traveler already uses that name.");
    if (await savePerson(clean, editing)) { setNotice(editing ? "Traveler updated." : "Traveler added."); clear(); }
  }

  return <>
    <div className="page-heading"><Link className="back-link" href="/trip"><Icon name="back" size={16} /> Ledger</Link><h1>Trip settings</h1></div>
    {notice && <p role="status" className="notice">{notice}</p>}
    {storageError && <p role="alert" className="error">{storageError}</p>}
    <div className="settings-layout">
      <section className="panel content-panel"><h2>Trip details</h2>
        <form className="stack" onSubmit={async event => {
          event.preventDefault();
          if (details?.name.trim() && await saveTrip({ ...trip, name: details.name.trim(), status: details.status, currency: details.currency, start: details.start, end: details.end })) {
            setDetails(null); setNotice("Trip details saved.");
          }
        }}>
          <TripOptions value={details || trip} onChange={setDetails} currencyLocked={trip.expenses.length > 0 || Boolean(trip.settlements?.length)} />
          <button className="button primary" disabled={!details?.name.trim() || saving}>Save trip details</button>
        </form>
      </section>
      <section className="panel content-panel"><h2>Travelers</h2>
        <ul className="traveler-list">{trip.people.map((person, index) => {
          const inUse = referencesTraveler(trip, person.id);
          return <li key={person.id}><Avatar person={person} index={index}/><div className="traveler-name"><strong>{person.name}</strong>{inUse && <p className="hint">This traveler is referenced by an expense or repayment.</p>}</div><button className="icon-button" aria-label={"Edit " + person.name} onClick={() => { setEditing(person.id); setName(person.name); setError(""); }}><Icon name="edit" size={16} /></button><button className="icon-button" disabled={saving || inUse} aria-label={"Remove " + person.name} onClick={async () => { if (await removePerson(person.id)) { if (editing === person.id) clear(); setNotice("Traveler removed."); } }}><Icon name="trash" size={16} /></button></li>;
        })}</ul>
        <form className="stack" onSubmit={submitTraveler}>
          <label className="field">{editing ? "Edit traveler name" : "New traveler name"}<input required maxLength={32} value={name} onChange={event => setName(event.target.value)} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          <div className="flex flex-wrap gap-2"><button className="button primary" disabled={saving || (!editing && trip.people.length >= maxPeople)}>{editing ? "Save traveler" : "Add traveler"}</button>{editing && <button type="button" className="button secondary" onClick={clear}>Cancel</button>}</div>
        </form>
      </section>
    </div>
  </>;
}
