const icons = {
  suitcase: <><rect x="4" y="7" width="16" height="13" rx="2"/><path d="M9 7V5a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2M8 11v5m8-5v5"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.2"/><rect x="14" y="3" width="7" height="7" rx="1.2"/><rect x="3" y="14" width="7" height="7" rx="1.2"/><rect x="14" y="14" width="7" height="7" rx="1.2"/></>,
  spark: <path d="M10 2l2.2 5.8L18 10l-5.8 2.2L10 18l-2.2-5.8L2 10l5.8-2.2L10 2zm9 12 1 2.8 2.8 1L20 19l-1 2.8-1-2.8-2.8-1.2 2.8-1z"/>,
  people: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-15a3 3 0 0 1 0 6m1 3a4 4 0 0 1 4 4v2"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>,
  back: <path d="M20 12H5m6-6-6 6 6 6"/>,
  wallet: <><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M21 10h-5a2 2 0 0 0 0 4h5m-5-2h.1"/></>,
  receipt: <><path d="M6 3v18l3-2 3 2 3-2 3 2V3l-3 2-3-2-3 2zM9 9h6m-6 4h6"/></>,
  exchange: <path d="M4 8h16m-4-4 4 4-4 4m4 4H4m4-4-4 4 4 4"/>,
  stay: <><path d="M3 18v-8m18 8v-5a2 2 0 0 0-2-2h-8v5M3 16h18"/><circle cx="7" cy="12" r="2"/></>,
  transport: <><path d="m5 11 2-5h10l2 5M5 17v2m14-2v2"/><rect x="4" y="11" width="16" height="6" rx="2"/><path d="M7 14h1m8 0h1"/></>,
  food: <path d="M4 3v5a3 3 0 0 0 6 0V3M7 3v18m13 0V3c-3 1-4 5-4 9h4"/>,
  activity: <><path d="m4 17 10-10 3 3L7 20zm10-10 3-3 3 3-3 3M3 21l4-1"/></>,
  edit: <path d="m4 16-1 5 5-1L20 8l-4-4zM13 7l4 4"/>,
  trash: <path d="M4 6h16M9 6V4h6v2M6 6l1 14h10l1-14M10 10v6m4-6v6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  pin: <><path d="M19 10c0 5-7 10-7 10s-7-5-7-10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/></>,
};

export const categoryIcons = { Stay: "stay", Transport: "transport", Food: "food", Activities: "activity", Other: "receipt" };

export function Icon({ name, size = 19 }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{icons[name]}</svg>;
}
