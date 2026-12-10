import test from "node:test";
import assert from "node:assert/strict";
import { handleImport as POST } from "../app/api/import/route.js";
import { POST as demoImport } from "../app/api/demo/import/route.js";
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

test("public demo sends only the fixed sample and rejects cross-site requests", async t => {
  const previousKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = "test-only";
  t.after(() => {
    if (previousKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = previousKey;
  });
  const provider = t.mock.method(globalThis, "fetch", async () => Response.json({
    candidates: [{ content: { parts: [{ text: '{"expenses":[],"notes":[]}' }] } }],
  }));
  const demoRequest = origin => new Request("https://triptab.example/api/demo/import", {
    method: "POST", headers: { origin, host: "triptab.example" }, body: '{"note":"A different note"}',
  });
  assert.equal((await demoImport(demoRequest("https://cross-site.example"))).status, 403);
  assert.equal(provider.mock.calls.length, 0);
  assert.equal((await demoImport(demoRequest("https://triptab.example"))).status, 200);
  const body = JSON.parse(provider.mock.calls[0].arguments[1].body);
  assert.deepEqual(JSON.parse(body.contents[0].parts[0].text), {
    note: exampleNote, people: sampleTrip.people, author: "a", currency: "INR",
  });
});
