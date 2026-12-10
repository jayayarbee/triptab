"use client";

import Link from "next/link";
import { useState } from "react";
import { exampleNote, maxExpenses, validateExpense } from "../lib/trip.js";
import { ExpenseExtras } from "./expense-extras.jsx";
import { ExpenseFields } from "./expense-fields.jsx";
import { Icon } from "./icon.jsx";
import { useTrip } from "./trip-context.jsx";

export function ImportNote() {
  const { demo, trip, ready, saveExpenses, saving, storageError } = useTrip();
  const ledger = demo ? "/demo" : "/trip";
  const [note, setNote] = useState(demo ? exampleNote : "");
  const [author, setAuthor] = useState(demo ? trip.people[0].id : "");
  const [drafts, setDrafts] = useState([]);
  const [notes, setNotes] = useState([]);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function readNote(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (note.trim().length < 12 || !author) {
      setError("Enter at least 12 characters and select the note author.");
      return;
    }
    setPending(true);
    try {
      const response = await fetch(demo ? "/api/demo/import" : "/api/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: demo ? undefined : JSON.stringify({ note, author, people: trip.people, currency: trip.currency }),
        signal: AbortSignal.timeout(28000),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "The note could not be imported.");
        return;
      }
      setDrafts(result.items.map(item => ({ ...item, id: crypto.randomUUID() })));
      setNotes(result.notes);
      if (!result.items.length) setNotice("No expense drafts were found.");
    } catch (error) {
      setError(error.name === "TimeoutError" ? "The import timed out. Try again." : "The import service is unavailable. Try again or add expenses manually.");
    } finally {
      setPending(false);
    }
  }

  async function saveDrafts(event) {
    event.preventDefault();
    const results = drafts.map(draft => validateExpense(draft, trip.people, trip.currency));
    const invalid = results.findIndex(result => result.error);
    if (invalid !== -1) {
      setError("Draft " + (invalid + 1) + " · " + results[invalid].error);
      return;
    }
    if (trip.expenses.length + drafts.length > maxExpenses) {
      setError("Remove some drafts to stay within this trip’s expense limit.");
      return;
    }
    if (!await saveExpenses(results.map(result => result.value))) return;
    setNotice(drafts.length === 1 ? "1 expense saved." : drafts.length + " expenses saved.");
    setDrafts([]);
    setNotes([]);
    if (!demo) setNote("");
    setError("");
  }

  return <>
    <div className="page-heading"><Link className="back-link" href={ledger}><Icon name="back" size={16} /> Overview</Link><h1>Import a trip note</h1><p>Turn a chat message into expense drafts you can edit before saving.</p></div>
    {!trip.people.length ? <section className="panel content-panel"><Link className="button primary" href="/trip/people">Add travelers first</Link></section> :
      <div className="import-layout">
        <section className="panel content-panel"><h2>Trip note</h2>
          <form className="stack" onSubmit={readNote}>
            <label className="field">Written by<select required disabled={demo} value={author} onChange={event => setAuthor(event.target.value)}><option value="">Select the author</option>{trip.people.map(person => <option key={person.id} value={person.id}>{person.name}</option>)}</select><span className="hint">“I” and “me” refer to this traveler.</span></label>
            <label className="field">Note<textarea required readOnly={demo} maxLength={2000} value={note} onChange={event => setNote(event.target.value)} placeholder="I paid for the airport cab for everyone…"/></label>
            {!demo && trip.sample && <button type="button" className="back-link" onClick={() => { setNote(exampleNote); setAuthor(trip.people[0].id); }}>Use example note</button>}
            <p className="hint">{demo ? "Google Gemini processes this example. You can edit the drafts it returns." : "The note and traveler names are sent to Google Gemini."}</p>
            <button className="button primary" disabled={!ready || pending || drafts.length > 0}><Icon name="spark" size={17} />{pending ? "Reading note…" : "Generate drafts"}</button>
          </form>
        </section>
        <section className="panel content-panel review"><h2>Review drafts</h2>
          {(error || storageError) && <p role="alert" className="error">{error || storageError}</p>}
          {notice && <p role="status" className="notice">{notice}<Link href={ledger}>View ledger</Link></p>}
          {notes.length > 0 && <ul className="warning-box">{notes.map((item, index) => <li key={index}>{item}</li>)}</ul>}
          {drafts.length ? <form onSubmit={saveDrafts} noValidate className="stack">
            {drafts.map((draft, index) => <div className="draft" key={draft.id}>
              <div className="draft-heading"><h3>Draft {index + 1}</h3><button className="icon-button" type="button" aria-label={"Remove draft " + (index + 1)} onClick={() => { setDrafts(drafts.filter(item => item.id !== draft.id)); setError(""); }}><Icon name="trash" size={17} /></button></div>
              {draft.issue && <p className="warning-box">{draft.issue}</p>}
              <ExpenseFields value={draft} currency={draft.currency || trip.currency} people={trip.people} onChange={value => setDrafts(drafts.map(item => item.id === draft.id ? value : item))} />
              <ExpenseExtras value={draft} base={trip.currency} demo={demo} onChange={update => setDrafts(current => current.map(item => item.id === draft.id ? update(item) : item))} />
            </div>)}
            <button className="button primary" type="submit" disabled={saving}><Icon name="check" size={17} /> Save {drafts.length} {drafts.length === 1 ? "expense" : "expenses"}</button>
          </form> : !notice && <div className="empty"><Icon name="receipt" size={24} /><p>{pending ? "Waiting for Gemini…" : "Generated drafts will appear here."}</p></div>}
        </section>
      </div>}
  </>;
}
