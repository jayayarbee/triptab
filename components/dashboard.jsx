"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { categories, expenseDraft, getBalances, getTransfers, maxExpenses, money, parseAmount, tripSummary, validateExpense } from "../lib/trip.js";
import { Avatar } from "./chrome.jsx";
import { ExpenseExtras } from "./expense-extras.jsx";
import { ExpenseFields } from "./expense-fields.jsx";
import { Icon, categoryIcons } from "./icon.jsx";
import { ReceiptField, receiptUrl, removeUnusedReceipt, uploadReceipt } from "./receipt-field.jsx";
import { useTrip } from "./trip-context.jsx";

function ExpenseDialog({ expense, quick, onClose }) {
  const { demo, trip, saveExpenses, deleteExpense, saving, storageError } = useTrip();
  const [draft, setDraft] = useState(() => {
    const value = expenseDraft(expense, trip.people, trip.currency);
    if (!quick) return value;
    const today = new Date();
    const date = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    return { ...value, date };
  });
  const [expanded, setExpanded] = useState(!quick);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [photo, setPhoto] = useState(null);
  const [preparing, setPreparing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const stagedReceipt = useRef(null);
  const dialog = useRef(null);
  const busy = saving || uploading || preparing;

  function discardStaged() {
    removeUnusedReceipt(stagedReceipt.current?.id);
    stagedReceipt.current = null;
  }

  function close() {
    discardStaged();
    onClose();
  }

  useEffect(() => { dialog.current.showModal(); }, []);

  async function save(event) {
    event.preventDefault();
    if (busy) return;
    setError("");
    if (!expense && trip.expenses.length >= maxExpenses) return setError("This trip has reached its expense limit.");
    const result = validateExpense(draft, trip.people, trip.currency);
    if (result.error) return setError(result.error);
    try {
      if (photo && !stagedReceipt.current) {
        setUploading(true);
        stagedReceipt.current = { id: await uploadReceipt(photo) };
      }
      const receiptId = stagedReceipt.current?.id || draft.receiptId;
      const value = receiptId ? { ...result.value, receiptId } : result.value;
      if (!await saveExpenses([value], expense?.id)) return;
      stagedReceipt.current = null;
      if (expense?.receiptId !== receiptId) removeUnusedReceipt(expense?.receiptId);
      onClose(expense ? "Expense updated." : "Expense added.");
    } catch (error) {
      setError(error.message);
    } finally {
      setUploading(false);
    }
  }

  return <dialog ref={dialog} className="dialog" aria-labelledby="expense-heading" onClose={close} onCancel={event => { if (busy) event.preventDefault(); }}>
    <div className="panel-heading"><div><h2 id="expense-heading">{expense ? "Edit expense" : quick ? "Quick add" : "Add expense"}</h2><p>Enter the total and who shared it.</p></div><button type="button" className="icon-button" aria-label="Close" disabled={busy} onClick={() => dialog.current.close()}><Icon name="close" /></button></div>
    <form onSubmit={save} className="dialog-body">
      <ExpenseFields value={draft} onChange={setDraft} people={trip.people} currency={draft.currency || trip.currency} compact={!expanded} />
      {!expanded && <button type="button" className="button secondary" onClick={() => setExpanded(true)}>More details</button>}
      {expanded && <><ExpenseExtras value={draft} onChange={setDraft} base={trip.currency} demo={demo} />
      {!demo && <ReceiptField receiptId={draft.receiptId} file={photo} busy={busy} onPreparing={setPreparing}
        onFile={file => { discardStaged(); setPhoto(file); }}
        onRemove={() => { discardStaged(); setPhoto(null); setDraft(current => ({ ...current, receiptId: undefined })); }} />}</>}
      {storageError && <p className="error" role="alert">{storageError}</p>}
      {error && <p className="error" role="alert">{error}</p>}
      {confirmDelete ? <div className="warning-box"><p>Delete this expense from the trip?</p><div className="flex flex-wrap gap-2"><button className="button danger" type="button" disabled={busy} onClick={async () => { if (await deleteExpense(expense.id)) { discardStaged(); removeUnusedReceipt(expense.receiptId); onClose("Expense deleted."); } }}>Delete expense</button><button type="button" className="button secondary" onClick={() => setConfirmDelete(false)}>Keep expense</button></div></div> :
        <div className="form-actions"><div>{expense && <button className="button text-button" type="button" onClick={() => setConfirmDelete(true)}><Icon name="trash" size={16} /> Delete</button>}</div><button type="submit" className="button primary" disabled={busy}>{uploading ? "Saving receipt..." : expense ? "Save changes" : "Add expense"}<Icon name="check" size={16} /></button></div>}
    </form>
  </dialog>;
}

function Metric({ icon, label, value, description }) {
  return <div className="metric panel"><span className={`metric-icon metric-${icon}`}><Icon name={icon} size={21} /></span><div><p className="metric-label">{label}</p><p className="metric-value">{value}</p><p className="metric-description">{description}</p></div></div>;
}

function Ledger({ expenses, people, currency, onEdit }) {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All categories");
  const names = new Map(people.map(person => [person.id, person.name]));
  const query = search.trim().toLowerCase();
  const shown = expenses.filter(expense => (category === "All categories" || expense.category === category) &&
    [expense.title, expense.note, expense.location?.label, expense.date, names.get(expense.payer)]
      .some(field => field?.toLowerCase().includes(query)));
  return <section className="panel ledger" aria-labelledby="expense-list-title">
    <div className="panel-heading"><div><h2 id="expense-list-title">Expenses</h2><p>Everything paid on this trip.</p></div>
      <label className="ledger-filter"><span className="sr-only">Filter by category</span><select value={category} onChange={event => setCategory(event.target.value)}>{["All categories", ...categories].map(name => <option key={name}>{name}</option>)}</select></label>
    </div>
    <label className="ledger-search"><span className="sr-only">Search expenses</span><input type="search" placeholder="Search expenses" value={search} onChange={event => setSearch(event.target.value)} /></label>
    {shown.length ? <div className="ledger-table"><table><thead><tr><th scope="col">Expense</th><th scope="col" className="payer-column">Paid by</th><th scope="col" className="amount-column">Amount</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>{shown.map(expense => <tr key={expense.id}>
        <td><div className="expense-name"><span className={`category-icon cat-${expense.category.toLowerCase()}`}><Icon name={categoryIcons[expense.category]} size={17} /></span><div><strong>{expense.title}</strong>{expense.note && <p className="expense-note">{expense.note}</p>}{expense.receiptId && <p><a className="underline" href={receiptUrl(expense.receiptId)} target="_blank" rel="noreferrer">View receipt</a></p>}{expense.date && <p><time dateTime={expense.date}>{expense.date}</time></p>}{expense.location?.label && <p>{expense.location.googlePlaceId ? <a className="underline" target="_blank" rel="noreferrer" href={"https://www.google.com/maps/search/?" + new URLSearchParams({ api: "1", query: expense.location.label, query_place_id: expense.location.googlePlaceId })}>{expense.location.label}</a> : expense.location.label}</p>}<p>{expense.category} <span>·</span> {expense.split && <span>{expense.split.mode === "exact" ? "Exact split" : expense.split.mode === "percent" ? "Percentage split" : "Weighted split"} · </span>}{expense.participants.length} {expense.participants.length === 1 ? "person" : "people"}<span className="mobile-payer"> · {names.get(expense.payer)}</span></p></div></div></td>
        <td className="payer-column">{names.get(expense.payer)}</td><td className="amount-column">{money(expense.amount, currency)}{expense.currency && <p className="hint">{money(expense.originalAmount, expense.currency)}</p>}</td><td className="edit-column"><button type="button" className="icon-button" onClick={() => onEdit(expense)} aria-label={`Edit ${expense.title}`}><Icon name="edit" size={16} /></button></td>
      </tr>)}</tbody></table></div> : <div className="empty"><Icon name="receipt" size={23} /><h3>{expenses.length ? "No matching expenses" : "No expenses yet"}</h3><p>{expenses.length ? "Change your search or category." : "Add an expense or import a trip note."}</p></div>}
    {expenses.length > 0 && <div className="ledger-footer">{shown.length} {shown.length === 1 ? "expense" : "expenses"}{shown.length !== expenses.length && ` of ${expenses.length}`}</div>}
  </section>;
}

function Balances({ balances, transfers, currency }) {
  const { trip, saving, storageError, recordSettlement, undoSettlement } = useTrip();
  const [selected, setSelected] = useState(null);
  const [partial, setPartial] = useState("");
  const [error, setError] = useState("");
  const [undoId, setUndoId] = useState("");
  const people = new Map(balances.map(person => [person.id, person.name]));
  const settlements = trip.settlements || [];

  async function record(event) {
    event.preventDefault();
    const amount = partial.trim() ? parseAmount(partial, currency) : selected.amount;
    if (!amount || amount > selected.amount) {
      setError("Enter an amount up to " + money(selected.amount, currency) + ".");
      return;
    }
    if (await recordSettlement({ ...selected, amount })) {
      setSelected(null);
      return;
    }
    setError("Could not record this repayment. Review the current balance and try again.");
  }
  return <section className="panel balances-panel" aria-labelledby="balance-title">
    <div className="panel-heading"><div><h2 id="balance-title">Who owes whom</h2><p>Suggested transfers to settle up.</p></div><span className="balance-icon"><Icon name="exchange" size={19} /></span></div>
    <div className="transfer-content">{transfers.length ? <ul className="transfers">{transfers.map(({ from, to, amount }) => <li key={`${from}-${to}`}>
      <span className="transfer-arrow"><Icon name="arrow" size={15} /></span><span className="transfer-name">{people.get(from)} <span>pays</span> {people.get(to)}</span><strong>{money(amount, currency)}</strong>
      <button type="button" className="button secondary repayment-button" disabled={saving || settlements.length >= 250} onClick={() => {
        setSelected({ from, to, amount }); setPartial(""); setError("");
      }}>Record payment</button>
    </li>)}</ul> : <p className="settled"><Icon name="check" size={17} /> {balances.length ? "Everyone is settled up." : "Add travelers to track their balances."}</p>}</div>
    {selected && <form className="content-panel stack" onSubmit={record}>
      <h3>{people.get(selected.from)} pays {people.get(selected.to)}</h3>
      <label className="field">Amount paid ({currency})<input inputMode="decimal" maxLength={15} value={partial} onChange={event => setPartial(event.target.value)} placeholder={"Full amount: " + money(selected.amount, currency)} /></label>
      {(error || storageError) && <p className="error" role="alert">{storageError || error}</p>}
      <div className="flex flex-wrap gap-2"><button className="button primary" disabled={saving}>Save payment</button><button type="button" className="button secondary" onClick={() => setSelected(null)}>Cancel</button></div>
    </form>}
    {settlements.length > 0 && <details className="content-panel repayment-history"><summary>Payment history ({settlements.length})</summary>
      {storageError && !selected && <p className="error" role="alert">{storageError}</p>}
      <ul className="stack">{[...settlements].reverse().map(item => <li key={item.id}>
        <p>{people.get(item.from)} paid {people.get(item.to)} <strong>{money(item.amount, currency)}</strong></p>
        <p className="hint"><time dateTime={item.date}>{new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(item.date))}</time></p>
        {undoId === item.id ? <div className="flex flex-wrap gap-2"><button type="button" className="button danger" disabled={saving} onClick={async () => { if (await undoSettlement(item.id)) { setUndoId(""); setSelected(null); } }}>Confirm undo</button><button type="button" className="button secondary" onClick={() => setUndoId("")}>Cancel</button></div> :
          <button type="button" className="text-button" onClick={() => setUndoId(item.id)}>Undo payment</button>}
      </li>)}</ul>
    </details>}
    {balances.length > 0 && <div className="balance-breakdown"><h3>Net balances</h3><ul>{balances.map((person, index) => <li key={person.id}><Avatar person={person} index={index} /><span className="balance-person">{person.name}</span><strong className={person.net > 0 ? "net-positive" : person.net < 0 ? "net-negative" : "net-zero"}>{person.net > 0 ? "+" : person.net < 0 ? "−" : ""}{money(Math.abs(person.net), currency)}</strong></li>)}</ul></div>}
  </section>;
}

function ShareSummary({ trip, transfers }) {
  const summary = tripSummary(trip, transfers);
  const [status, setStatus] = useState("");
  const field = useRef(null);

  async function copy() {
    setStatus("");
    try {
      await navigator.clipboard.writeText(summary);
      setStatus("Summary copied.");
    } catch {
      field.current.focus();
      field.current.select();
      setStatus("Select and copy the summary from the text box.");
    }
  }

  return <details className="panel content-panel share-summary">
    <summary>Share trip summary</summary>
    <div className="stack mt-3">
      <label className="field">Message<textarea ref={field} value={summary} readOnly rows={Math.min(12, summary.split("\n").length)} /></label>
      <div className="flex flex-wrap gap-2">
        <button className="button secondary" type="button" onClick={copy}>Copy summary</button>
        <a className="button secondary" href={"https://wa.me/?" + new URLSearchParams({ text: summary })} target="_blank" rel="noreferrer">Open in WhatsApp</a>
      </div>
      {status && <p className="hint" role="status">{status}</p>}
    </div>
  </details>;
}

export function Dashboard() {
  const { demo, trip, ready } = useTrip();
  const [quick, setQuick] = useState(false);
  const [editing, setEditing] = useState(undefined);
  const [notice, setNotice] = useState("");
  const balances = getBalances(trip.people, trip.expenses, trip.settlements);
  const transfers = getTransfers(balances);
  const total = trip.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const owing = transfers.reduce((sum, transfer) => sum + transfer.amount, 0);

  return <>
    <section className={`trip-banner${trip.sample ? " trip-banner-sample" : ""}`} aria-labelledby="trip-title">
      <div className="trip-copy"><p className="trip-kicker"><Icon name={trip.sample ? "pin" : "suitcase"} size={15} />{trip.sample ? "SAMPLE TRIP" : "TRIP OVERVIEW"}</p><h1 id="trip-title">{trip.name}</h1>
      <div className="banner-members"><div className="avatar-stack">{trip.people.slice(0, 5).map((person, index) => <Avatar person={person} index={index} key={person.id} />)}</div>{demo ? <span>{trip.people.length} travelers</span> : <Link href="/trip/people">{trip.people.length} {trip.people.length === 1 ? "traveler" : "travelers"}<Icon name="arrow" size={14} /></Link>}</div></div>
    </section>
    <div className="overview-actions"><div><h2>Trip overview</h2><p>Track shared costs and settle up.</p></div><div className="flex flex-wrap gap-2">
      {trip.people.length > 0 && <button type="button" className="button secondary" disabled={!ready || trip.expenses.length >= maxExpenses} onClick={() => { setNotice(""); setQuick(true); setEditing(null); }}>Quick add</button>}
      <Link href={demo ? "/demo/import" : "/trip/import"} className="button secondary"><Icon name="spark" size={17} /> Import note</Link>
      {trip.people.length ? <button type="button" className="button primary" disabled={!ready || trip.expenses.length >= maxExpenses} onClick={() => { setNotice(""); setQuick(false); setEditing(null); }}><Icon name="plus" size={19} /> Add expense</button> : <Link href="/trip/people" className="button primary"><Icon name="plus" size={19} /> Add travelers</Link>}</div></div>
    {notice && <p className="notice" role="status"><Icon name="check" size={16} />{notice}</p>}
    <div className="metric-grid">
      <Metric icon="wallet" label="Total spent" value={money(total, trip.currency)} description="All recorded expenses" />
      <Metric icon="receipt" label="Expenses" value={trip.expenses.length} description="Entries in the ledger" />
      <Metric icon="exchange" label="To settle" value={money(owing, trip.currency)} description={transfers.length ? `${transfers.length} suggested ${transfers.length === 1 ? "transfer" : "transfers"}` : "No transfers needed"} />
    </div>
    <div className="dashboard-grid"><Ledger expenses={trip.expenses} people={trip.people} currency={trip.currency} onEdit={expense => { setNotice(""); setEditing(expense); }} /><Balances balances={balances} transfers={transfers} currency={trip.currency} /></div>
    <ShareSummary trip={trip} transfers={transfers} />
    {editing !== undefined && <ExpenseDialog expense={editing} quick={quick && !editing} onClose={message => { setEditing(undefined); if (message) setNotice(message); }} />}
  </>;
}
