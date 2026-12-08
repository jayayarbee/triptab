"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";

import { referencesTraveler, getBalances, getTransfers } from "../lib/trip.js";

const TripContext = createContext(null);
export const emptyTrip = { name: "", currency: "INR", status: "Planned", people: [], expenses: [] };

export function TripProvider({ children }) {
  const [trips, setTrips] = useState([]);
  const [selectedId, setSelectedId] = useState("");
  const [ready, setReady] = useState(false);
  const [storageError, setStorageError] = useState("");
  const [saving, setSaving] = useState(false);
  const locked = useRef(false);
  const trip = trips.find(item => item.id === selectedId);

  useEffect(() => {
    const controller = new AbortController();
    setSelectedId(sessionStorage.getItem("triptab.current") || "");
    fetch("/api/trips", { signal: controller.signal }).then(async response => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      setTrips(result);
      setReady(true);
    }).catch(error => { if (error.name !== "AbortError") setStorageError(error.message); });
    return () => controller.abort();
  }, []);

  function selectTrip(id) {
    sessionStorage.setItem("triptab.current", id);
    setSelectedId(id);
  }

  async function saveTrip(next) {
    if (locked.current) return false;
    locked.current = true;
    setSaving(true);
    setStorageError("");
    try {
      const result = await fetch("/api/trips", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(next) });
      const saved = await result.json();
      if (!result.ok) throw new Error(saved.error);
      setTrips(current => current.some(item => item.id === saved.id) ? current.map(item => item.id === saved.id ? saved : item) : [...current, saved]);
      return true;
    } catch (error) {
      setStorageError(error.message || "Could not save this trip.");
      return false;
    } finally {
      locked.current = false;
      setSaving(false);
    }
  }

  async function createTrip(details) {
    const id = crypto.randomUUID();
    if (!await saveTrip({ ...emptyTrip, ...details, id, revision: 0 })) return false;
    selectTrip(id);
    return true;
  }

  function saveExpenses(values, editId) {
    return saveTrip({ ...trip, expenses: editId
      ? trip.expenses.map(item => item.id === editId ? { ...values[0], id: editId } : item)
      : [...trip.expenses, ...values.map(value => ({ ...value, id: crypto.randomUUID() }))] });
  }

  function deleteExpense(id) {
    return saveTrip({ ...trip, expenses: trip.expenses.filter(item => item.id !== id) });
  }

  function recordSettlement({ from, to, amount }) {
    const suggested = getTransfers(getBalances(trip.people, trip.expenses, trip.settlements))
      .find(transfer => transfer.from === from && transfer.to === to);
    const settlements = trip.settlements || [];
    if (!suggested || !Number.isSafeInteger(amount) || amount <= 0 || amount > suggested.amount || settlements.length >= 250) return false;
    return saveTrip({ ...trip, settlements: [...settlements, { from, to, amount, id: crypto.randomUUID(), date: new Date().toISOString() }] });
  }

  function undoSettlement(id) {
    return saveTrip({ ...trip, settlements: (trip.settlements || []).filter(item => item.id !== id) });
  }

  function savePerson(name, id) {
    return saveTrip({ ...trip, people: id
      ? trip.people.map(person => person.id === id ? { ...person, name } : person)
      : [...trip.people, { id: crypto.randomUUID(), name }] });
  }

  function removePerson(id) {
    if (referencesTraveler(trip, id)) return false;
    return saveTrip({ ...trip, people: trip.people.filter(person => person.id !== id) });
  }

  return <TripContext.Provider value={{ trips, trip, ready, saving, storageError, selectTrip, createTrip, saveTrip, saveExpenses, deleteExpense, recordSettlement, undoSettlement, savePerson, removePerson }}>{children}</TripContext.Provider>;
}

export function useTrip() {
  return useContext(TripContext);
}
