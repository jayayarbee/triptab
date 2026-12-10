"use client";

import { useRef, useState } from "react";
import { currencies } from "../lib/currencies.js";

export function ExpenseExtras({ value, onChange, base, demo }) {
  const searchVersion = useRef(0);
  const [search, setSearch] = useState(null);
  const [rateError, setRateError] = useState("");
  const [quoting, setQuoting] = useState(false);
  const query = value.location?.label?.trim() || "";
  const visibleSearch = search?.query === query ? search : null;

  async function lookup() {
    const version = ++searchVersion.current;
    setSearch({ query, pending: true });
    try {
      const response = await fetch("/api/places?" + new URLSearchParams({ q: query }));
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      if (version === searchVersion.current) setSearch({ query, places: result.places });
    } catch (error) {
      if (version === searchVersion.current) setSearch({ query, error: error.message });
    }
  }

  const currency = value.currency || base;
  async function quote() {
    setQuoting(true);
    setRateError("");
    try {
      const response = await fetch("/api/rates?" + new URLSearchParams({ from: currency, to: base }));
      const result = await response.json();
      if (!response.ok) throw new Error(result.error);
      onChange(current => (current.currency || base) === currency ? { ...current, rate: result.rate, rateDate: result.date } : current);
    } catch (error) { setRateError(error.message); }
    finally { setQuoting(false); }
  }
  return <div className="field-wide stack">
    {!demo && <label className="field">Expense currency<select value={currency} onChange={event => onChange(current => ({ ...current, currency: event.target.value, rate: undefined, rateDate: undefined }))}>{currencies.map(code => <option key={code}>{code}</option>)}</select></label>}
    {currency !== base && <div className="stack"><button type="button" className="button secondary" disabled={quoting} onClick={quote}>{quoting ? "Fetching rate…" : "Fetch exchange rate"}</button>
      {value.rate && <p className="hint">1 {currency} = {value.rate} {base} · {value.rateDate}</p>}
      {rateError && <p className="error" role="alert">{rateError}</p>}</div>}
    <label className="field">Payment location<input maxLength={200} value={value.location?.label || ""} onChange={event => { const label = event.target.value; searchVersion.current++; setSearch(null); onChange(current => ({ ...current, location: { label } })); }} placeholder="Venue or address" /></label>
    {!demo && <button className="button secondary" type="button" disabled={visibleSearch?.pending || query.length < 3} onClick={lookup}>{visibleSearch?.pending ? "Searching..." : "Find place"}</button>}
    {visibleSearch?.error && <p className="error" role="alert">{visibleSearch.error}</p>}
    {visibleSearch?.places && (visibleSearch.places.length ? <ul className="stack">
      {visibleSearch.places.map((place, index) => <li key={index}><button className="button secondary" type="button" onClick={() => {
        onChange(current => ({ ...current, location: place.provider === "google" ? { label: query, googlePlaceId: place.googlePlaceId, provider: "google" } : { ...place, provider: "geoapify" } }));
        setSearch(null);
      }}>{place.label}</button></li>)}
    </ul> : <p className="hint" role="status">No places found. Try adding the city or postcode.</p>)}
    {(visibleSearch?.places?.some(place => place.provider === "google") || value.location?.googlePlaceId) && <p className="hint" translate="no">{value.location?.googlePlaceId ? "Place linked · Google Maps" : "Google Maps"}</p>}
    {(visibleSearch?.places?.some(place => place.provider !== "google") || value.location?.provider === "geoapify") && <p className="hint"><a className="underline" href="https://www.geoapify.com/" target="_blank" rel="noreferrer">Powered by Geoapify</a> · <a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></p>}
  </div>;
}
