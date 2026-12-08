import { getSession } from "../../../lib/server-session.js";

export async function GET(request) {
  if (!await getSession()) return Response.json({ error: "Sign in again to search for places." }, { status: 401 });
  const query = new URL(request.url).searchParams.get("q")?.trim();
  if (!query || query.length < 3 || query.length > 200) return Response.json({ error: "Enter a place name of 3–200 characters." }, { status: 400 });

  const googleKey = process.env.TRIPTAB_GOOGLE_MAPS_KEY?.trim();
  if (googleKey) return searchGoogle(query, googleKey);
  const key = process.env.TRIPTAB_GEOAPIFY_KEY?.trim();
  if (!key) return Response.json({ error: "Set a Google Maps demo key or Geoapify key to search. You can still type and save a location." }, { status: 503 });

  try {
    const params = new URLSearchParams({ text: query, format: "json", limit: "5", apiKey: key });
    const response = await fetch("https://api.geoapify.com/v1/geocode/autocomplete?" + params, {
      cache: "no-store", signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) return Response.json({ error: "Place search quota was reached. Try again later." }, { status: 429 });
    if (response.status === 401 || response.status === 403) return Response.json({ error: "Geoapify rejected the key. Check its configuration." }, { status: 502 });
    if (!response.ok) throw new Error();
    const { results } = await response.json();
    if (!Array.isArray(results)) throw new Error();
    return Response.json({ places: results.flatMap(result => {
      const { formatted, lat, lon } = result;
      if (typeof formatted !== "string" || !formatted.trim() || !Number.isFinite(lat) || !Number.isFinite(lon)) return [];
      return [{ label: formatted.trim().slice(0, 200), lat, lon }];
    }) });
  } catch {
    return Response.json({ error: "Geoapify is unavailable right now. You can still type and save a location." }, { status: 502 });
  }
}


async function searchGoogle(query, key) {
  try {
    const response = await fetch("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Goog-Api-Key": key,
        "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress" },
      body: JSON.stringify({ textQuery: query, pageSize: 5 }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) return Response.json({ error: "Google Maps quota reached. Try again tomorrow with a demo key." }, { status: 429 });
    if (response.status === 401 || response.status === 403) return Response.json({ error: "Google Maps rejected the key. Check that it supports Places API (New)." }, { status: 502 });
    if (!response.ok) throw new Error();
    const { places = [] } = await response.json();
    return Response.json({ places: places.flatMap(place => {
      const label = [place.displayName?.text, place.formattedAddress].filter(Boolean).join(" · ");
      return place.id && label ? [{ label, googlePlaceId: place.id, provider: "google" }] : [];
    }) });
  } catch {
    return Response.json({ error: "Google Maps search is unavailable. You can still type and save a location." }, { status: 502 });
  }
}
