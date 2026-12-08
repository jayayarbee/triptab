"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { categories, expenseDraft, getBalances, getTransfers, maxExpenses, money, validateExpense } from "../lib/trip.js";
import { Avatar } from "./chrome.jsx";
import { ExpenseFields } from "./expense-fields.jsx";
import { Icon, categoryIcons } from "./icon.jsx";
import { useTrip } from "./trip-context.jsx";

function ExpenseDialog({ expense, onClose }) {
  const { trip, saveExpenses, deleteExpense } = useTrip();
  const [draft, setDraft] = useState(() => expenseDraft(expense, trip.people));
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dialog = useRef(null);

  useEffect(() => { dialog.current.showModal(); }, []);

  function save(event) {
    event.preventDefault();
    if (!expense && trip.expenses.length >= maxExpenses) return setError("This trip has reached its expense limit.");
    const result = validateExpense(draft, trip.people);
    if (result.error) return setError(result.error);
    saveExpenses([result.value], expense?.id);
    onClose(expense ? "Expense updated." : "Expense added.");
  }

  return <dialog ref={dialog} className="dialog" aria-labelledby="expense-heading" onClose={() => onClose()}>
    <div className="panel-heading"><div><h2 id="expense-heading">{expense ? "Edit expense" : "Add expense"}</h2><p>Enter the total and who shared it.</p></div><button type="button" className="icon-button" aria-label="Close" onClick={() => dialog.current.close()}><Icon name="close" /></button></div>
    <form onSubmit={save} className="dialog-body">
      <ExpenseFields value={draft} onChange={setDraft} people={trip.people} />
      {error && <p className="error" role="alert">{error}</p>}
      {confirmDelete ? <div className="warning-box"><p>Delete this expense from the trip?</p><div className="flex flex-wrap gap-2"><button className="button danger" type="button" onClick={() => { deleteExpense(expense.id); onClose("Expense deleted."); }}>Delete expense</button><button type="button" className="button secondary" onClick={() => setConfirmDelete(false)}>Keep expense</button></div></div> :
        <div className="form-actions"><div>{expense && <button className="button text-button" type="button" onClick={() => setConfirmDelete(true)}><Icon name="trash" size={16} /> Delete</button>}</div><button type="submit" className="button primary">{expense ? "Save changes" : "Add expense"}<Icon name="check" size={16} /></button></div>}
    </form>
  </dialog>;
}

function Metric({ icon, label, value, description }) {
  return <div className="metric panel"><span className={`metric-icon metric-${icon}`}><Icon name={icon} size={21} /></span><div><p className="metric-label">{label}</p><p className="metric-value">{value}</p><p className="metric-description">{description}</p></div></div>;
}

function Ledger({ expenses, people, onEdit }) {
  const [category, setCategory] = useState("All categories");
  const names = new Map(people.map(person => [person.id, person.name]));
  const shown = expenses.filter(expense => category === "All categories" || expense.category === category);
  return <section className="panel ledger" aria-labelledby="expense-list-title">
    <div className="panel-heading"><div><h2 id="expense-list-title">Expenses</h2><p>Everything paid on this trip.</p></div>
      <label className="ledger-filter"><span className="sr-only">Filter by category</span><select value={category} onChange={event => setCategory(event.target.value)}>{["All categories", ...categories].map(name => <option key={name}>{name}</option>)}</select></label>
    </div>
    {shown.length ? <div className="ledger-table"><table><thead><tr><th scope="col">Expense</th><th scope="col" className="payer-column">Paid by</th><th scope="col" className="amount-column">Amount</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
      <tbody>{shown.map(expense => <tr key={expense.id}>
        <td><div className="expense-name"><span className={`category-icon cat-${expense.category.toLowerCase()}`}><Icon name={categoryIcons[expense.category]} size={17} /></span><div><strong>{expense.title}</strong><p>{expense.category} <span>·</span> {expense.participants.length} {expense.participants.length === 1 ? "person" : "people"}<span className="mobile-payer"> · {names.get(expense.payer)}</span></p></div></div></td>
        <td className="payer-column">{names.get(expense.payer)}</td><td className="amount-column">{money(expense.amount)}</td><td className="edit-column"><button type="button" className="icon-button" onClick={() => onEdit(expense)} aria-label={`Edit ${expense.title}`}><Icon name="edit" size={16} /></button></td>
      </tr>)}</tbody></table></div> : <div className="empty"><Icon name="receipt" size={23} /><h3>{expenses.length ? "No expenses in this category" : "No expenses yet"}</h3><p>{expenses.length ? "Choose another category to see more." : "Add an expense or import a trip note."}</p></div>}
    {expenses.length > 0 && <div className="ledger-footer">{shown.length} {shown.length === 1 ? "expense" : "expenses"}{shown.length !== expenses.length && ` of ${expenses.length}`}</div>}
  </section>;
}

function Balances({ balances, transfers }) {
  const people = new Map(balances.map(person => [person.id, person.name]));
  return <section className="panel balances-panel" aria-labelledby="balance-title">
    <div className="panel-heading"><div><h2 id="balance-title">Who owes whom</h2><p>Suggested transfers to settle up.</p></div><span className="balance-icon"><Icon name="exchange" size={19} /></span></div>
    <div className="transfer-content">{transfers.length ? <ul className="transfers">{transfers.map(({ from, to, amount }) => <li key={`${from}-${to}`}>
      <span className="transfer-arrow"><Icon name="arrow" size={15} /></span><span className="transfer-name">{people.get(from)} <span>pays</span> {people.get(to)}</span><strong>{money(amount)}</strong>
    </li>)}</ul> : <p className="settled"><Icon name="check" size={17} /> {balances.length ? "Everyone is settled up." : "Add travelers to track their balances."}</p>}</div>
    {balances.length > 0 && <div className="balance-breakdown"><h3>Net balances</h3><ul>{balances.map((person, index) => <li key={person.id}><Avatar person={person} index={index} /><span className="balance-person">{person.name}</span><strong className={person.net > 0 ? "net-positive" : person.net < 0 ? "net-negative" : "net-zero"}>{person.net > 0 ? "+" : person.net < 0 ? "−" : ""}{money(Math.abs(person.net))}</strong></li>)}</ul></div>}
  </section>;
}

export function Dashboard() {
  const { trip, ready } = useTrip();
  const [editing, setEditing] = useState(undefined);
  const [notice, setNotice] = useState("");
  const balances = getBalances(trip.people, trip.expenses);
  const transfers = getTransfers(balances);
  const total = trip.expenses.reduce((sum, expense) => sum + expense.amount, 0);
  const owing = transfers.reduce((sum, transfer) => sum + transfer.amount, 0);

  return <>
    <section className={`trip-banner${trip.sample ? " trip-banner-sample" : ""}`} aria-labelledby="trip-title">
      <div className="trip-copy"><p className="trip-kicker"><Icon name={trip.sample ? "pin" : "suitcase"} size={15} />{trip.sample ? "SAMPLE TRIP" : "TRIP OVERVIEW"}</p><h1 id="trip-title">{trip.name}</h1>
      <div className="banner-members"><div className="avatar-stack">{trip.people.slice(0, 5).map((person, index) => <Avatar person={person} index={index} key={person.id} />)}</div><Link href="/people">{trip.people.length} {trip.people.length === 1 ? "traveler" : "travelers"}<Icon name="arrow" size={14} /></Link></div></div>
    </section>
    <div className="overview-actions"><div><h2>Trip overview</h2><p>Track shared costs and settle up.</p></div><div className="flex flex-wrap gap-2">
      <Link href="/import" className="button secondary"><Icon name="spark" size={17} /> Import note</Link>
      {trip.people.length ? <button type="button" className="button primary" disabled={!ready || trip.expenses.length >= maxExpenses} onClick={() => { setNotice(""); setEditing(null); }}><Icon name="plus" size={19} /> Add expense</button> : <Link href="/people" className="button primary"><Icon name="plus" size={19} /> Add travelers</Link>}</div></div>
    {notice && <p className="notice" role="status"><Icon name="check" size={16} />{notice}</p>}
    <div className="metric-grid">
      <Metric icon="wallet" label="Total spent" value={money(total)} description="All recorded expenses" />
      <Metric icon="receipt" label="Expenses" value={trip.expenses.length} description="Entries in the ledger" />
      <Metric icon="exchange" label="To settle" value={money(owing)} description={transfers.length ? `${transfers.length} suggested ${transfers.length === 1 ? "transfer" : "transfers"}` : "No transfers needed"} />
    </div>
    <div className="dashboard-grid"><Ledger expenses={trip.expenses} people={trip.people} onEdit={expense => { setNotice(""); setEditing(expense); }} /><Balances balances={balances} transfers={transfers} /></div>
    {editing !== undefined && <ExpenseDialog expense={editing} onClose={message => { setEditing(undefined); if (message) setNotice(message); }} />}
  </>;
}
