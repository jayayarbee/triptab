import test from "node:test";
import assert from "node:assert/strict";
import { exampleNote, getBalances, getTransfers, parseAmount, sampleTrip, tripSummary, expenseDraft, validSettlements, validateExpense } from "../lib/trip.js";
import { normalizeImport, parseImportRequest } from "../lib/import.js";

const { people, expenses } = sampleTrip;

test("splits fractional rupees in integer paise in traveler order", () => {
  assert.equal(parseAmount("₹1,234.56"), 123456);
  const { value } = validateExpense({ title: "Snacks", amount: "0.10", category: "Food", payer: "a", participants: ["m", "p", "a"] }, people);
  assert.deepEqual(value.participants, ["a", "p", "m"]);
  assert.deepEqual(getBalances(people, [value]).map(person => person.net), [6, -3, -3, 0]);
});

test("credits the full payment when the payer is excluded", () => {
  const balances = getBalances(people, [{ amount: 101, payer: "a", participants: ["p", "m"] }]);
  assert.deepEqual(balances.map(person => person.net), [101, -51, -50, 0]);
  assert.deepEqual(getTransfers(balances), [{ from: "p", to: "a", amount: 51 }, { from: "m", to: "a", amount: 50 }]);
});

test("sample ledger reconciles", () => {
  assert.equal(expenses.reduce((sum, item) => sum + item.amount, 0), 1040000);
  const balances = getBalances(people, expenses);
  assert.equal(balances.reduce((sum, person) => sum + person.net, 0), 0);
  assert.deepEqual(getTransfers(balances).map(item => [item.from, item.amount]), [["p", 180000], ["r", 140000], ["m", 70000]]);
});

test("rejects malformed requests, duplicate people and unknown authors", () => {
  const request = { note: exampleNote, people, author: "a" };
  assert.deepEqual(parseImportRequest(request), request);
  for (const body of [null, {}, { ...request, author: "unknown" }, { ...request, people: [people[0], people[0]] }, { ...request, note: 100 }]) {
    assert.equal(parseImportRequest(body), null);
  }
});

test("keeps unknown people and malformed amounts unresolved for review", () => {
  assert.deepEqual(normalizeImport(null, people), { items: [], notes: [] });
  const result = normalizeImport({ expenses: [null, "bad", { title: "Cab", amount: 1200, payer: "stranger", participants: ["a", "stranger"] }] }, people);
  assert.equal(result.items.length, 1);
  assert.equal(result.items[0].amount, "");
  assert.equal(result.items[0].payer, "");
  assert.deepEqual(result.items[0].participants, []);
  assert.match(result.items[0].issue, /Confirm everyone/);
});

test("partial repayments reduce the balance and undo restores it", () => {
  const payment = { id: "payment-1", from: "p", to: "a", amount: 100000, date: "2026-12-08T12:00:00.000Z" };
  assert.equal(validSettlements([payment], people), true);
  assert.equal(validSettlements([payment, payment], people), false);
  assert.equal(validSettlements([{ ...payment, to: "unknown" }], people), false);
  assert.equal(validSettlements([{ ...payment, amount: -1 }], people), false);
  const adjusted = getBalances(people, expenses, [payment]);
  assert.equal(adjusted.reduce((sum, person) => sum + person.net, 0), 0);
  assert.equal(getTransfers(adjusted).find(item => item.from === "p").amount, 80000);
  assert.equal(getTransfers(getBalances(people, expenses, [])).find(item => item.from === "p").amount, 180000);
});

test("validates expense dates and preserves notes", () => {
  const draft = { title: "Cab", amount: "400", category: "Transport", payer: "a", participants: ["a"], date: "2026-12-08", note: "  Airport pickup  " };
  assert.equal(validateExpense(draft, people).value.note, "Airport pickup");
  assert.equal(validateExpense(draft, people).value.date, draft.date);
  assert.equal(validateExpense({ ...draft, date: "2026-02-30" }, people).error, "Enter a valid expense date.");
});

test("exact amounts survive editing and reconcile a converted expense", () => {
  const draft = { title: "Room", amount: "10.01", currency: "USD", rate: 83.17, rateDate: "2026-12-08",
    payer: "a", category: "Stay", participants: ["p", "m"], splitMode: "exact", splitInputs: { p: "6.00", m: "4.01" } };
  const { value } = validateExpense(draft, people);
  assert.deepEqual(value.split.values, [600, 401]);
  assert.deepEqual(expenseDraft(value, people).splitInputs, { p: "6.00", m: "4.01" });
  const balances = getBalances(people, [value]);
  assert.equal(balances.reduce((sum, person) => sum + person.net, 0), 0);
  assert.equal(balances.find(person => person.id === "p").net, -49902);
  assert.ok(validateExpense({ ...draft, splitInputs: { p: "6.00", m: "4.00" } }, people).error);
});

test("weighted shares allocate remainders deterministically", () => {
  const draft = { title: "Snack", amount: "0.04", payer: "a", category: "Food",
    participants: ["p", "m"], splitMode: "shares", splitInputs: { p: "2" } };
  const { value } = validateExpense(draft, people);
  assert.deepEqual(value.split.values, [2, 1]);
  assert.deepEqual(getBalances(people, [value]).map(person => person.net), [4, -3, -1, 0]);
});

test("trip summary uses remaining balances after recorded payments", () => {
  const transfers = getTransfers(getBalances(people, expenses, [{ from: "p", to: "a", amount: 100000 }]));
  const summary = tripSummary(sampleTrip, transfers);
  assert.match(summary, /10,400/);
  assert.match(summary, /2,900/);
  assert.match(summary, /Priya → Aarav: ₹800/);
});

test("percentages use hundredths and must total 100 percent", () => {
  const draft = { title: "Cab", amount: "100", payer: "a", category: "Transport",
    participants: ["p", "m"], splitMode: "percent", splitInputs: { p: "62.55", m: "37.45" } };
  const { value } = validateExpense(draft, people);
  assert.deepEqual(value.split.values, [6255, 3745]);
  assert.deepEqual(getBalances(people, [value]).map(person => person.net), [10000, -6255, -3745, 0]);
  assert.ok(validateExpense({ ...draft, splitInputs: { p: "62.56", m: "37.45" } }, people).error);
});
