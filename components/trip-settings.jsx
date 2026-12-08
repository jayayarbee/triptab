"use client";

import Link from "next/link";
import { useState } from "react";
import { maxPeople } from "../lib/trip.js";
import { Avatar } from "./chrome.jsx";
import { Icon } from "./icon.jsx";
import { useTrip } from "./trip-context.jsx";

export function TripSettings() {
  const { trip, ready, renameTrip, savePerson, removePerson, startBlankTrip } = useTrip();
  const [title, setTitle] = useState(null);
  const [name, setName] = useState("");
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirm, setConfirm] = useState(false);

  function submitTraveler(event) {
    event.preventDefault();
    const clean = name.trim();
    if (!clean) return setError("Enter a traveler name.");
    if (trip.people.some(person => person.id !== editing && person.name.toLowerCase() === clean.toLowerCase())) {
      return setError("A traveler already uses that name.");
    }
    savePerson(clean, editing);
    setNotice(editing ? "Traveler updated." : "Traveler added.");
    cancelEdit();
  }

  function cancelEdit() {
    setName("");
    setEditing(null);
    setError("");
  }

  return <>
    <div className="page-heading"><Link className="back-link" href="/"><Icon name="back" size={16} /> Overview</Link><h1>Trip settings</h1><p>Manage the trip and the travelers who share its expenses.</p></div>
    {notice && <p role="status" className="notice">{notice}</p>}
    <div className="settings-layout">
      <section className="panel content-panel"><h2>Trip name</h2>
        <form className="stack" onSubmit={event => { event.preventDefault(); const value = (title ?? trip.name).trim(); if (value) { renameTrip(value); setTitle(null); setNotice("Trip name saved."); } }}>
          <label className="field">Name<input required pattern=".*\S.*" maxLength={64} value={title ?? trip.name} onChange={event => setTitle(event.target.value)} /></label>
          <button className="button secondary" disabled={!ready || title === null}>Save trip name</button>
        </form>
        <div className="reset-section"><h3>Start a blank trip</h3><p>This will replace the current trip and all its expenses in this browser.</p>
          {confirm ? <div className="warning-box stack"><p>Replace this trip?</p><div className="flex flex-wrap gap-2"><button className="button danger" onClick={() => { startBlankTrip(); cancelEdit(); setTitle(null); setConfirm(false); setNotice("Blank trip started."); }}>Replace trip</button><button className="button secondary" onClick={() => setConfirm(false)}>Cancel</button></div></div> :
            <button className="button secondary" disabled={!ready} onClick={() => setConfirm(true)}>Start blank trip</button>}
        </div>
      </section>
      <section className="panel content-panel"><h2>Travelers</h2>
        <ul className="traveler-list">{trip.people.map((person, index) => {
          const inUse = trip.expenses.some(expense => expense.payer === person.id || expense.participants.includes(person.id));
          return <li key={person.id}><Avatar person={person} index={index}/><div className="traveler-name"><strong>{person.name}</strong>{inUse && <p className="hint">Remove their expense references before deleting.</p>}</div><button className="icon-button" disabled={!ready} aria-label={"Edit " + person.name} onClick={() => { setEditing(person.id); setName(person.name); setError(""); }}><Icon name="edit" size={16} /></button><button className="icon-button" disabled={!ready || inUse} aria-label={"Remove " + person.name} onClick={() => { removePerson(person.id); if (editing === person.id) cancelEdit(); setNotice("Traveler removed."); }}><Icon name="trash" size={16} /></button></li>;
        })}</ul>
        <form className="stack" onSubmit={submitTraveler}>
          <label className="field">{editing ? "Edit traveler name" : "New traveler name"}<input required maxLength={32} value={name} onChange={event => setName(event.target.value)} /></label>
          {error && <p role="alert" className="error">{error}</p>}
          {trip.people.length >= maxPeople && !editing && <p className="hint">This trip has reached its traveler limit.</p>}
          <div className="flex flex-wrap gap-2"><button className="button primary" disabled={!ready || (!editing && trip.people.length >= maxPeople)}>{editing ? "Save traveler" : "Add traveler"}</button>{editing && <button type="button" className="button secondary" onClick={cancelEdit}>Cancel</button>}</div>
        </form>
      </section>
    </div>
  </>;
}
