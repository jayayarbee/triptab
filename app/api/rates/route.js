import { getSession } from "../../../lib/server-session.js";
import { currencies } from "../../../lib/currencies.js";

export async function GET(request) {
  if (!await getSession()) return Response.json({ error: "Sign in again to look up rates." }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  if (!currencies.includes(from) || !currencies.includes(to) || from === to) {
    return Response.json({ error: "Choose two different supported currencies." }, { status: 400 });
  }
  try {
    const response = await fetch("https://api.frankfurter.dev/v2/rates?" + new URLSearchParams({ base: from, quotes: to }), { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error();
    const [{ rate, date } = {}] = await response.json();
    if (!Number.isFinite(rate) || rate <= 0 || !/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error();
    return Response.json({ rate, date });
  } catch {
    return Response.json({ error: "Exchange rate unavailable. Try again or enter the amount in the trip currency." }, { status: 502 });
  }
}
