import test from "node:test";
import assert from "node:assert/strict";
import { amountText, convertMinor } from "../lib/currencies.js";
import { expenseDraft, sampleTrip, validateExpense } from "../lib/trip.js";

test("preserves a historical quote while rounding once into ledger minor units", () => {
  const draft = { ...expenseDraft(null, sampleTrip.people), title: "Train", amount: "1.01", currency: "USD", rate: 84.123, rateDate: "2026-12-08" };
  const { value } = validateExpense(draft, sampleTrip.people, "INR");
  assert.equal(value.amount, 8496);
  assert.equal(value.originalAmount, 101);
  assert.equal(expenseDraft(value, sampleTrip.people, "INR").amount, "1.01");
  assert.equal(validateExpense({ ...draft, rate: undefined }, sampleTrip.people, "INR").error, "Fetch an exchange rate first.");
});

test("converts zero-decimal currencies", () => {
  assert.equal(convertMinor(100, "JPY", "INR", 0.55), 5500);
  assert.equal(amountText(100, "JPY"), "100");
});
