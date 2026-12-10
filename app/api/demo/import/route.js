import { sameOrigin } from "../../../../lib/server-session.js";
import { exampleNote, sampleTrip } from "../../../../lib/trip.js";
import { handleImport } from "../../import/route.js";

export const maxDuration = 30;

export function POST(request) {
  if (!sameOrigin(request)) return Response.json({ error: "Invalid request origin." }, { status: 403 });
  return handleImport(new Request(request.url, {
    method: "POST",
    headers: { "x-vercel-forwarded-for": request.headers.get("x-vercel-forwarded-for") || "local" },
    body: JSON.stringify({ note: exampleNote, author: sampleTrip.people[0].id, people: sampleTrip.people, currency: "INR" }),
  }), { demo: true });
}
