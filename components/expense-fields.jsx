"use client";

import { useId } from "react";
import { categories, money, parseAmount } from "../lib/trip.js";
import { Icon } from "./icon.jsx";

export function ExpenseFields({ value, onChange, people, currency = "INR", compact = false }) {
  const id = useId();
  const amount = parseAmount(value.amount, currency);
  const count = value.participants.length;
  const mode = value.splitMode || "equal";
  const share = count && amount ? Math.floor(amount / count) : 0;

  function setField(field, next) {
    onChange({ ...value, [field]: next });
  }

  return <div className="fields-grid">
    <label className="field field-wide">Expense name<input required maxLength={80} value={value.title} onChange={event => setField("title", event.target.value)} placeholder="e.g. Airport cab" /></label>
    <label className="field">Amount ({currency})<input required inputMode="decimal" maxLength={15} value={value.amount} onChange={event => setField("amount", event.target.value)} placeholder="0.00" /></label>
    <label className="field">Category<select value={value.category} onChange={event => setField("category", event.target.value)}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
    <label className="field field-wide">Paid by<select required value={value.payer} onChange={event => setField("payer", event.target.value)}><option value="">Choose a traveler</option>{people.map(person => <option value={person.id} key={person.id}>{person.name}</option>)}</select></label>
    {!compact && <><label className="field">Date<input type="date" value={value.date || ""} onChange={event => setField("date", event.target.value)} /></label>
    <label className="field field-wide">Note <span className="hint">Optional</span><textarea rows={2} maxLength={240} value={value.note || ""} onChange={event => setField("note", event.target.value)} placeholder="What was included, or how it was paid" /></label></>}
    <fieldset className="field-wide split-field" aria-describedby={`${id}-share`}>
      <legend>Split between</legend>
      {!compact && <label className="field split-method">Split method<select value={mode} onChange={event => onChange({ ...value, splitMode: event.target.value, splitInputs: {} })}>
        <option value="equal">Equal</option><option value="exact">Exact amounts</option><option value="percent">Percentages</option><option value="shares">Weighted shares</option>
      </select></label>}
      <div className="flex flex-wrap gap-2">
        {people.map(person => <label className="person-check" key={person.id}>
          <input type="checkbox" checked={value.participants.includes(person.id)} onChange={event => setField("participants", event.target.checked ? [...value.participants, person.id] : value.participants.filter(item => item !== person.id))} />
          <span><Icon name="check" size={13} />{person.name}</span>
        </label>)}
      </div>
      {mode !== "equal" && <div className="split-inputs">{people.filter(person => value.participants.includes(person.id)).map(person => <label className="field" key={person.id}>
        {person.name} {mode === "exact" ? "(" + currency + ")" : mode === "percent" ? "(%)" : "(shares)"}
        <input inputMode={mode === "shares" ? "numeric" : "decimal"} maxLength={mode === "exact" ? 15 : mode === "percent" ? 6 : 3} value={value.splitInputs?.[person.id] ?? (mode === "shares" ? "1" : "")}
          onChange={event => setField("splitInputs", { ...value.splitInputs, [person.id]: event.target.value })} />
      </label>)}</div>}
      <p id={`${id}-share`} className="hint">{mode === "exact" ? "Amounts must add up to the expense total." : mode === "percent" ? "Percentages must add up to 100%." : mode === "shares" ? "Use more shares for anyone who owes a larger portion." : share ? `${amount % count ? "About " : ""}${money(share, currency)} per person` : "Choose who shared this expense."}</p>
    </fieldset>
  </div>;
}
