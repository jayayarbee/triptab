import { currencies } from "./currencies.js";
import { categories, maxPeople, parseAmount } from "./trip.js";

const clean = (value, max) => typeof value === "string" ? value.trim().slice(0, max) : "";

export function parseImportRequest(body) {
  if (!body || !Array.isArray(body.people) || body.people.length < 1 || body.people.length > maxPeople) return null;
  const note = typeof body.note === "string" ? body.note.trim() : "";
  if (note.length < 12 || note.length > 2000) return null;
  const people = [];
  const ids = new Set();
  const names = new Set();
  for (const person of body.people) {
    const id = clean(person?.id, 50);
    const name = clean(person?.name, 32);
    if (!/^[\w-]{1,50}$/.test(id) || !name || ids.has(id) || names.has(name.toLowerCase())) return null;
    people.push({ id, name });
    ids.add(id);
    names.add(name.toLowerCase());
  }
  if (!ids.has(body.author)) return null;
  if (body.currency !== undefined && !currencies.includes(body.currency)) return null;
  return { note, people, author: body.author, ...(body.currency && { currency: body.currency }) };
}

export function normalizeImport(value, people, currency = "INR") {
  const notes = Array.isArray(value?.notes) ? value.notes.map(note => clean(note, 240)).filter(Boolean).slice(0, 6) : [];
  const skipped = [];
  const allowed = new Set(people.map(person => person.id));
  const items = (Array.isArray(value?.expenses) ? value.expenses : []).slice(0, 8).flatMap(expense => {
    if (!expense || typeof expense !== "object") return [];
    const title = clean(expense.title, 80);
    const expenseCurrency = typeof expense.currency === "string" ? expense.currency.trim().toUpperCase() : "";
    if (/^[A-Z]{3}$/.test(expenseCurrency) && expenseCurrency !== currency) {
      skipped.push(`${title || "An expense"} uses ${expenseCurrency}. Enter it manually to save the exchange rate.`);
      return [];
    }
    const amount = parseAmount(expense.amount, currency) ? expense.amount.trim() : "";
    const payer = allowed.has(expense.payer) ? expense.payer : "";
    const category = categories.includes(expense.category) ? expense.category : "Other";
    const participants = Array.isArray(expense.participants) ? [...new Set(expense.participants)].filter(id => allowed.has(id)) : [];
    const containsUnknown = Array.isArray(expense.participants) && expense.participants.some(id => !allowed.has(id));
    const issues = [clean(expense.issue, 240)];
    if (!amount) issues.push("Check the amount in " + currency + ".");
    if (!payer) issues.push("Choose who paid.");
    if (!participants.length || containsUnknown) issues.push("Confirm everyone included in the split.");
    if (!title && !amount && !payer && !participants.length && !issues[0]) return [];
    return [{ title, amount, payer, category, participants: containsUnknown ? [] : participants, issue: issues.filter(Boolean).join(" ") }];
  });
  return { items, notes: [...new Set([...skipped, ...notes])].slice(0, 6) };
}
