import test from "node:test";
import assert from "node:assert/strict";
import { handleImport as POST } from "../app/api/import/route.js";
import { exampleNote, sampleTrip } from "../lib/trip.js";

function request(note = exampleNote) {
  return new Request("http://localhost/api/import", {
    method: "POST",
    body: JSON.stringify({ note, people: sampleTrip.people, author: "a" }),
  });
}

test("import reports a missing server credential and rejects bad input", async () => {
  const previousKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  try {
    assert.equal((await POST(request())).status, 503);
    assert.equal((await POST(request("short"))).status, 400);
  } finally {
    if (previousKey !== undefined) process.env.GEMINI_API_KEY = previousKey;
  }
});

test("import returns editable drafts and keeps an unclear split unresolved", async t => {
  const previousKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-only";
  t.after(() => {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  });
  const fixtures = [
    { title: "Airport cab", amount: "1200", payer: "a", participants: ["a", "p", "m", "r"], category: "Transport", issue: "" },
    { title: "Lunch", amount: "600", payer: "p", participants: ["p", "m"], category: "Food", issue: "" },
    { title: "Dinner", amount: "900", payer: "a", participants: [], category: "Food", issue: "The dinner split is unclear." },
  ];
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify({ expenses: fixtures, notes: ["Review dinner."] }) }] } }],
  }));
  const response = await POST(request(exampleNote + " I paid ₹900 for dinner but forgot who shared it."));
  assert.equal(response.status, 200);
  assert.equal(fetch.mock.calls.length, 1);
  const { items, notes } = await response.json();
  assert.deepEqual(items.slice(0, 2), fixtures.slice(0, 2));
  assert.deepEqual(items[2].participants, []);
  assert.match(items[2].issue, /split is unclear/);
  assert.deepEqual(notes, ["Review dinner."]);
});

test("import retries a transient provider error and never saves truncated drafts", async t => {
  const previousKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-only";
  t.after(() => {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  });
  const provider = t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ finishReason: "MAX_TOKENS", content: { parts: [{ text: '{"expenses":[' }] } }],
  }));
  provider.mock.mockImplementationOnce(async () => new Response(null, { status: 503 }));
  const response = await POST(request());
  assert.equal(provider.mock.calls.length, 2);
  assert.equal(response.status, 422);
  assert.match((await response.json()).error, /Split the note/);
});

test("foreign-currency items stay out of the draft list even if Gemini includes them", async t => {
  const previousKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-only";
  t.after(() => {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  });
  const item = { title: "Dinner", amount: "65", currency: "EUR", payer: "a", participants: ["a", "p"], category: "Food", issue: "" };
  t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ content: { parts: [{ text: JSON.stringify({ expenses: [item], notes: [] }) }] } }],
  }));
  const response = await POST(request("I paid 65 EUR for dinner with Priya."));
  assert.deepEqual(await response.json(), { items: [], notes: ["Dinner uses EUR. Enter it manually to save the exchange rate."] });
});
