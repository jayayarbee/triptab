"use client";

import { useId } from "react";
import { categories, money, parseAmount } from "../lib/trip.js";
import { Icon } from "./icon.jsx";

export function ExpenseFields({ value, onChange, people }) {
  const id = useId();
  const amount = parseAmount(value.amount);
  const count = value.participants.length;
  const share = count && amount ? Math.floor(amount / count) : 0;

  function setField(field, next) {
    onChange({ ...value, [field]: next });
  }

  return <div className="fields-grid">
    <label className="field field-wide">Expense name<input required maxLength={80} value={value.title} onChange={event => setField("title", event.target.value)} placeholder="e.g. Airport cab" /></label>
    <label className="field">Amount (₹)<input required inputMode="decimal" maxLength={15} value={value.amount} onChange={event => setField("amount", event.target.value)} placeholder="0.00" /></label>
    <label className="field">Category<select value={value.category} onChange={event => setField("category", event.target.value)}>{categories.map(category => <option key={category}>{category}</option>)}</select></label>
    <label className="field field-wide">Paid by<select required value={value.payer} onChange={event => setField("payer", event.target.value)}><option value="">Choose a traveler</option>{people.map(person => <option value={person.id} key={person.id}>{person.name}</option>)}</select></label>
    <fieldset className="field-wide split-field" aria-describedby={`${id}-share`}>
      <legend>Split equally between</legend>
      <div className="flex flex-wrap gap-2">
        {people.map(person => <label className="person-check" key={person.id}>
          <input type="checkbox" checked={value.participants.includes(person.id)} onChange={event => setField("participants", event.target.checked ? [...value.participants, person.id] : value.participants.filter(item => item !== person.id))} />
          <span><Icon name="check" size={13} />{person.name}</span>
        </label>)}
      </div>
      <p id={`${id}-share`} className="hint">{share ? `${amount % count ? "About " : ""}${money(share)} per person` : "Choose who shared this expense."}</p>
    </fieldset>
  </div>;
}
