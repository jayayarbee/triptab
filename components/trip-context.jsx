"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { expenseDraft, maxExpenses, maxPeople, sampleTrip, validateExpense } from "../lib/trip.js";

const TripContext = createContext(null);
const storageKey = "triptab.trip.v1";

function readTrip(value) {
  if (typeof value?.name !== "string" || !value.name.trim() || !Array.isArray(value.people) || !Array.isArray(value.expenses)) return null;
  if (value.people.length > maxPeople || value.expenses.length > maxExpenses) return null;
  const ids = new Set();
  const names = new Set();
  for (const person of value.people) {
    if (typeof person?.id !== "string" || typeof person?.name !== "string" || !person.name.trim() || ids.has(person.id) || names.has(person.name.toLowerCase())) return null;
    ids.add(person.id);
    names.add(person.name.toLowerCase());
  }
  const expenseIds = new Set();
  for (const expense of value.expenses) {
    if (typeof expense?.id !== "string" || typeof expense?.title !== "string" || !Number.isInteger(expense.amount) || !Array.isArray(expense.participants) || expenseIds.has(expense.id)) return null;
    if (expense.participants.some(id => !ids.has(id)) || new Set(expense.participants).size !== expense.participants.length) return null;
    if (validateExpense(expenseDraft(expense, value.people), value.people).error) return null;
    expenseIds.add(expense.id);
  }
  return value;
}

export function TripProvider({ children }) {
  const [trip, setTrip] = useState(sampleTrip);
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState(false);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const stored = readTrip(JSON.parse(saved));
        if (stored) setTrip(stored);
        else setStorageError(true);
      }
    } catch { setStorageError(true); }
    finally { setReady(true); }
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(storageKey, JSON.stringify(trip)); }
    catch { setStorageError(true); }
  }, [ready, trip]);

  function saveExpenses(values, editId) {
    const additions = editId ? [] : values.map(value => ({ ...value, id: crypto.randomUUID() }));
    setTrip(current => ({ ...current, expenses: editId
      ? current.expenses.map(item => item.id === editId ? { ...values[0], id: editId } : item)
      : [...current.expenses, ...additions].slice(0, maxExpenses) }));
  }

  function deleteExpense(id) {
    setTrip(current => ({ ...current, expenses: current.expenses.filter(item => item.id !== id) }));
  }

  function renameTrip(name) {
    setTrip(current => ({ ...current, name, sample: false }));
  }

  function savePerson(name, id) {
    const newId = id || crypto.randomUUID();
    setTrip(current => ({ ...current, people: id
      ? current.people.map(person => person.id === id ? { ...person, name } : person)
      : [...current.people, { id: newId, name }].slice(0, maxPeople) }));
  }

  function removePerson(id) {
    setTrip(current => current.expenses.some(expense => expense.payer === id || expense.participants.includes(id))
      ? current : { ...current, people: current.people.filter(person => person.id !== id) });
  }

  function startBlankTrip() {
    setTrip({ name: "My trip", sample: false, people: [], expenses: [] });
  }

  return <TripContext.Provider value={{ trip, ready, storageError, saveExpenses, deleteExpense, renameTrip, savePerson, removePerson, startBlankTrip }}>{children}</TripContext.Provider>;
}

export function useTrip() {
  return useContext(TripContext);
}
