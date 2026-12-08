import test from "node:test";
import assert from "node:assert/strict";
import { exampleNote, getBalances, getTransfers, parseAmount, sampleTrip, validateExpense } from "../lib/trip.js";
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
