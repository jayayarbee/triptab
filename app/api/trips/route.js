import { getSession, sameOrigin, supabase } from "../../../lib/server-session.js";
import { sampleTrip, maxPeople, maxExpenses, validExpenseSplit, validSettlements } from "../../../lib/trip.js";
import { currencies } from "../../../lib/currencies.js";

import { receiptIdPattern } from "../../../lib/receipts.js";

const table = "/rest/v1/triptab_trips";
const sampleId = "0974b046-e54a-4760-ab6e-2a43c5682c2f";
const response = (error, status) => Response.json({ error }, { status });
const tripRow = ({ id, data, revision }) => ({ ...data, id, revision });

export async function GET() {
  const session = await getSession();
  if (!session) return response("Sign in to view your trips.", 401);
  try {
    const ownerFilter = "owner_id=eq." + encodeURIComponent(session.user.id);
    const result = await supabase(table + "?select=id,data,revision&order=created_at.asc&" + ownerFilter, session);
    if (!result.ok) throw new Error();
    let rows = await result.json();
    if (!rows.length) {
      const seed = await supabase(table + "?on_conflict=owner_id,id", {
        ...session, method: "POST", headers: { Prefer: "resolution=ignore-duplicates,return=representation" },
        body: JSON.stringify({ owner_id: session.user.id, id: sampleId, data: { ...sampleTrip, currency: "INR", status: "Active" } }),
      });
      if (!seed.ok) throw new Error();
      rows = await seed.json();
      if (!rows.length) {
        const existing = await supabase(table + "?id=eq." + sampleId + "&" + ownerFilter, session);
        if (!existing.ok) throw new Error();
        rows = await existing.json();
      }
    }
    return Response.json(rows.map(tripRow));
  } catch { return response("Could not load trips. Check Supabase configuration and try again.", 503); }
}

export async function PUT(request) {
  if (!sameOrigin(request)) return response("Invalid request origin.", 403);
  const session = await getSession();
  if (!session) return response("Sign in again to save your trip.", 401);
  try {
    const raw = await request.text();
    if (raw.length > 300000) return response("Trip is too large.", 413);
    const { id, revision, ...data } = JSON.parse(raw);
    if (typeof id !== "string" || !/^[0-9a-f-]{36}$/i.test(id) || !Number.isInteger(revision) || revision < 0 ||
        typeof data.name !== "string" || !data.name.trim() || data.name.length > 64 || !currencies.includes(data.currency) ||
        !["Planned", "Active", "Completed"].includes(data.status) || !Array.isArray(data.people) || data.people.length > maxPeople ||
        !Array.isArray(data.expenses) || data.expenses.length > maxExpenses ||
        data.expenses.some(expense => expense?.receiptId !== undefined &&
          (typeof expense.receiptId !== "string" || !receiptIdPattern.test(expense.receiptId))) ||
        data.expenses.some(expense => !validExpenseSplit(expense)) ||
        !validSettlements(data.settlements, data.people)) return response("Invalid trip details.", 400);

    const ownerFilter = "owner_id=eq." + encodeURIComponent(session.user.id);
    const url = revision ? table + "?id=eq." + id + "&revision=eq." + revision + "&" + ownerFilter : table;
    const body = revision ? {data, revision: revision + 1} : {id, owner_id: session.user.id, data};
    const result = await supabase(url, { token: session.token, method: revision ? "PATCH" : "POST", headers: { Prefer: "return=representation" }, body: JSON.stringify(body) });
    if (result.status === 409) return response("The trip already exists. Reload before retrying.", 409);
    if (!result.ok) throw new Error();
    const [row] = await result.json();
    if (!row) return response("The trip changed in another tab. Reload before retrying.", 409);
    return Response.json(tripRow(row));
  } catch { return response("Could not save this trip.", 503); }
}
