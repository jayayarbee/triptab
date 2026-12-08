import { amountText, convertMinor, currencies, digits } from "./currencies.js";

export const categories = ["Food", "Transport", "Stay", "Activities", "Other"];
export const maxExpenses = 250;
export const maxPeople = 12;

export const sampleTrip = {
  name: "Goa weekend",
  sample: true,
  people: [
    { id: "a", name: "Aarav" }, { id: "p", name: "Priya" },
    { id: "m", name: "Maya" }, { id: "r", name: "Rohan" },
  ],
  expenses: [
    { id: "1", title: "Beachside villa", amount: 640000, payer: "a", participants: ["a", "p", "m", "r"], category: "Stay" },
    { id: "2", title: "Airport cab", amount: 120000, payer: "p", participants: ["a", "p", "m", "r"], category: "Transport" },
    { id: "3", title: "Dinner at the beach", amount: 180000, payer: "m", participants: ["a", "p", "m"], category: "Food" },
    { id: "4", title: "Kayak rentals", amount: 100000, payer: "r", participants: ["p", "r"], category: "Activities" },
  ],
};

export const exampleNote = "I paid ₹1,200 for the airport cab for everyone. Priya paid ₹600 for lunch for just her and Maya.";

export function money(amount, currency = "INR") {
  const precision = digits(currency);
  const fraction = amount % 10 ** precision === 0 ? 0 : precision;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en", { style: "currency", currency, minimumFractionDigits: fraction, maximumFractionDigits: fraction }).format(amount / 10 ** precision);
}

export function parseAmount(value, currency = "INR") {
  if (typeof value !== "string") return null;
  const match = /^\s*(?:₹\s*)?(\d{1,6}|\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.(\d{1,2}))?\s*$/.exec(value);
  if (!match) return null;
  const precision = digits(currency);
  if ((match[2]?.length || 0) > precision) return null;
  const paise = Number(match[1].replaceAll(",", "")) * 10 ** precision + Number((match[2] || "").padEnd(precision, "0"));
  return paise > 0 && paise <= 99999999 ? paise : null;
}

function allocateShares(amount, weights) {
  const total = BigInt(weights.reduce((sum, weight) => sum + weight, 0));
  const parts = weights.map((weight, index) => {
    const units = BigInt(amount) * BigInt(weight);
    return { index, amount: Number(units / total), remainder: units % total };
  });
  const remaining = amount - parts.reduce((sum, part) => sum + part.amount, 0);
  const ranked = [...parts].sort((a, b) => a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1);
  for (const part of ranked.slice(0, remaining)) part.amount++;
  return parts.map(part => part.amount);
}

export function validExpenseSplit(expense) {
  if (expense?.split === undefined) return true;
  const { split, participants, originalAmount, amount } = expense;
  if (!split || !["exact", "shares", "percent"].includes(split.mode) || !Array.isArray(split.values) ||
      !Array.isArray(participants) || !participants.length || participants.length > maxPeople ||
      new Set(participants).size !== participants.length || split.values.length !== participants.length ||
      !Number.isSafeInteger(amount) || amount < 1 || amount > 9999999999) return false;
  const limit = split.mode === "exact" ? 99999999 : split.mode === "percent" ? 10000 : 999;
  if (!split.values.every(value => Number.isSafeInteger(value) && value > 0 && value <= limit)) return false;
  const total = split.values.reduce((sum, value) => sum + value, 0);
  if (split.mode === "percent") return total === 10000;
  return split.mode !== "exact" || total === (originalAmount ?? amount);
}

export function validateExpense(draft, people, base = "INR") {
  const title = draft.title.trim();
  const currency = draft.currency || base;
  if (!currencies.includes(currency)) return { error: "Choose an expense currency." };
  const originalAmount = parseAmount(draft.amount, currency);
  if (!originalAmount) return { error: "Enter a valid amount in " + currency + "." };
  if (currency !== base && (!Number.isFinite(draft.rate) || draft.rate <= 0 || !draft.rateDate)) return { error: "Fetch an exchange rate first." };
  const amount = currency === base ? originalAmount : convertMinor(originalAmount, currency, base, draft.rate);
  const participants = people.filter(person => draft.participants.includes(person.id)).map(person => person.id);
  if (!title || title.length > 80) return { error: "Enter an expense name of 1–80 characters." };
  if (!Number.isSafeInteger(amount) || amount > 9999999999) return { error: "The converted amount is too large." };
  if (!people.some(person => person.id === draft.payer)) return { error: "Choose who paid." };
  if (!participants.length) return { error: "Select at least one person for the split." };
  if (amount < participants.length) return { error: "There must be at least one paisa per person in the split." };
  let split;
  if (draft.splitMode && draft.splitMode !== "equal") {
    const mode = draft.splitMode;
    if (!["exact", "shares", "percent"].includes(mode)) return { error: "Choose a split method." };
    const values = participants.map(id => {
      const input = draft.splitInputs?.[id] ?? (mode === "shares" ? "1" : "");
      if (mode === "percent") return /^\d{1,3}(?:\.\d{1,2})?$/.test(input) ? parseAmount(input, "INR") : null;
      return mode === "exact" ? parseAmount(input, currency) : /^[1-9]\d{0,2}$/.test(input) ? Number(input) : null;
    });
    split = { mode, values };
    if (!validExpenseSplit({ split, participants, originalAmount, amount })) {
      return { error: mode === "exact" ? "Enter each person's amount so the split matches the expense total." : mode === "percent" ? "Enter percentages that add up to 100%." : "Enter between 1 and 999 shares for each selected traveler." };
    }
  }
  if (!categories.includes(draft.category)) return { error: "Choose a category." };
  if (draft.date && (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date) || Number.isNaN(Date.parse(draft.date)) || new Date(draft.date).toISOString().slice(0, 10) !== draft.date)) return { error: "Enter a valid expense date." };
  const note = draft.note?.trim() || "";
  if (note.length > 240) return { error: "Keep the note to 240 characters." };
  return { value: { title, amount,
    ...(split && { split }),
    ...(draft.date && { date: draft.date }),
    ...(note && { note }), payer: draft.payer, participants, category: draft.category,
    ...(currency !== base && { currency, originalAmount, rate: draft.rate, rateDate: draft.rateDate }),
    ...(draft.location?.label?.trim() && { location: { ...draft.location, label: draft.location.label.trim() } })
  } };
}

export function expenseDraft(expense, people, base = "INR") {
  if (!expense) return { title: "", amount: "", payer: people[0]?.id || "", participants: people.map(({ id }) => id), category: "Other" };
  const split = expense.split;
  return { ...expense, amount: amountText(expense.originalAmount ?? expense.amount, expense.currency || base),
    ...(split && { splitMode: split.mode, splitInputs: Object.fromEntries(expense.participants.map((id, index) =>
      [id, split.mode === "exact" ? amountText(split.values[index], expense.currency || base) : split.mode === "percent" ? amountText(split.values[index], "INR") : String(split.values[index])])) }) };
}

export function getBalances(people, expenses, settlements = []) {
  const net = new Map(people.map(person => [person.id, 0]));
  for (const { amount, payer, participants, split } of expenses) {
    net.set(payer, net.get(payer) + amount);
    const shares = split ? allocateShares(amount, split.values) : null;
    const equal = Math.floor(amount / participants.length);
    const remainder = amount % participants.length;
    participants.forEach((id, index) => net.set(id, net.get(id) - (shares?.[index] ?? (equal + Number(index < remainder)))));
  }
  for (const { from, to, amount } of settlements) {
    net.set(from, net.get(from) + amount);
    net.set(to, net.get(to) - amount);
  }
  return people.map(person => ({ ...person, net: net.get(person.id) }));
}

export function referencesTraveler(trip, id) {
  return trip.expenses.some(expense => expense.payer === id || expense.participants.includes(id))
    || (trip.settlements || []).some(({ from, to }) => from === id || to === id);
}

export function validSettlements(settlements, people) {
  if (settlements === undefined) return true;
  if (!Array.isArray(settlements) || settlements.length > 250) return false;
  const travelers = new Set(people.map(person => person?.id));
  const ids = new Set();
  return settlements.every(item => {
    if (typeof item?.id !== "string" || ids.has(item.id) || typeof item.from !== "string" ||
        typeof item.to !== "string" || item.from === item.to || !travelers.has(item.from) ||
        !travelers.has(item.to) || !Number.isSafeInteger(item.amount) || item.amount <= 0 ||
        item.amount > 250 * 9999999999 || typeof item.date !== "string" ||
        !/^\d{4}-\d{2}-\d{2}T/.test(item.date) || Number.isNaN(Date.parse(item.date))) return false;
    ids.add(item.id);
    return true;
  });
}

export function getTransfers(balances) {
  const creditors = balances.filter(person => person.net > 0).map(person => ({ ...person })).sort((a, b) => b.net - a.net);
  const debtors = balances.filter(person => person.net < 0).map(person => ({ ...person })).sort((a, b) => a.net - b.net);
  const transfers = [];
  let i = 0;
  let j = 0;
  while (i < debtors.length && j < creditors.length) {
    const from = debtors[i];
    const to = creditors[j];
    const amount = Math.min(-from.net, to.net);
    transfers.push({ from: from.id, to: to.id, amount });
    from.net += amount;
    to.net -= amount;
    if (!from.net) i++;
    if (!to.net) j++;
  }
  return transfers;
}


export function tripSummary(trip, transfers) {
  const names = new Map(trip.people.map(person => [person.id, person.name]));
  const total = trip.expenses.reduce((sum, item) => sum + item.amount, 0);
  const outstanding = transfers.reduce((sum, item) => sum + item.amount, 0);
  return [
    trip.name,
    "Trip spending: " + money(total, trip.currency),
    "Left to settle: " + money(outstanding, trip.currency),
    "",
    ...(transfers.length ? transfers.map(({ from, to, amount }) =>
      names.get(from) + " → " + names.get(to) + ": " + money(amount, trip.currency)) : ["Everyone is settled up."]),
  ].join("\n");
}
