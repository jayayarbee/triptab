import { randomUUID } from "node:crypto";
import { getSession, sameOrigin, supabase } from "../../../lib/server-session.js";
import { maxReceiptBytes, receiptFormat, receiptIdPattern, receiptTypes } from "../../../lib/receipts.js";

const result = (error, status) => Response.json({ error }, { status });
const objectPath = (userId, id) => "/storage/v1/object/triptab-receipts/" + userId + "/" + id;

export async function POST(request) {
  if (!sameOrigin(request)) return result("Invalid request origin.", 403);
  const session = await getSession();
  if (!session) return result("Sign in again to upload a receipt.", 401);
  const type = request.headers.get("content-type");
  if (!receiptTypes.includes(type)) return result("Choose a JPEG, PNG, or WebP receipt photo.", 415);
  if (Number(request.headers.get("content-length")) > maxReceiptBytes) return result("Receipt photos must be 3 MB or smaller.", 413);
  try {
    const bytes = new Uint8Array(await request.arrayBuffer());
    if (bytes.length > maxReceiptBytes) return result("Receipt photos must be 3 MB or smaller.", 413);
    if (receiptFormat(bytes) !== type) return result("This file does not match a supported photo format.", 415);
    const id = randomUUID();
    const uploaded = await supabase(objectPath(session.user.id, id), {
      token: session.token, method: "POST", headers: { "Content-Type": type }, body: bytes,
    });
    if (!uploaded.ok) return result("Receipt storage is unavailable. Check the Supabase receipt setup.", 503);
    return Response.json({ id }, { status: 201 });
  } catch {
    return result("Could not upload the receipt. Try again.", 502);
  }
}

export async function GET(request) {
  const session = await getSession();
  if (!session) return result("Sign in again to view receipts.", 401);
  const id = new URL(request.url).searchParams.get("id");
  if (!receiptIdPattern.test(id || "")) return result("Receipt not found.", 404);
  try {
    const file = await supabase(objectPath(session.user.id, id).replace("/object/", "/object/authenticated/"), { token: session.token });
    if (!file.ok) return result("Receipt could not be opened.", file.status === 404 ? 404 : 502);
    const type = file.headers.get("content-type");
    if (!receiptTypes.includes(type)) return result("Unsupported receipt format.", 415);
    return new Response(file.body, { headers: { "Content-Type": type, "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
  } catch {
    return result("Could not open the receipt. Try again.", 502);
  }
}

export async function DELETE(request) {
  if (!sameOrigin(request)) return result("Invalid request origin.", 403);
  const session = await getSession();
  if (!session) return result("Sign in again to remove a receipt.", 401);
  const id = new URL(request.url).searchParams.get("id");
  if (!receiptIdPattern.test(id || "")) return result("Receipt not found.", 404);
  try {
    const trips = await supabase("/rest/v1/triptab_trips?select=data&owner_id=eq." + encodeURIComponent(session.user.id), { token: session.token });
    if (!trips.ok) return result("Could not verify whether this receipt is in use.", 503);
    const rows = await trips.json();
    if (rows.some(({ data }) => data.expenses?.some(item => item.receiptId === id))) return result("This receipt is still attached to an expense.", 409);
    const deleted = await supabase(objectPath(session.user.id, id), { token: session.token, method: "DELETE" });
    if (!deleted.ok && deleted.status !== 404) return result("Could not remove the receipt.", 502);
    return new Response(null, { status: 204 });
  } catch {
    return result("Could not remove the receipt.", 502);
  }
}
