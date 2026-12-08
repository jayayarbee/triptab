# TripTab

TripTab helps friends keep track of shared trip expenses that would otherwise get buried in group chats. Paste a trip note, select its author, and review the extracted expense drafts before saving. The ledger shows each traveler's net balance and suggests transfers to settle the trip.

**Milestone 2 · Product Hunt option.** [Splitwise](https://www.producthunt.com/products/splitwise) inspired the shared-expense ledger. TripTab builds on that idea with a note-to-draft workflow designed for informal trip messages.

## Try it

The Goa weekend opens with four travelers and four expenses totaling ₹10,400. The sample suggests ₹3,900 in transfers. Use **Import note → Use example note** to try the draft review. The cab should be split among all four travelers, and Priya's lunch should be split between Priya and Maya. **Trip settings** lets you rename the trip, manage travelers, or replace the example with a blank trip.

The MVP stores one trip in the current browser. It uses INR and splits each expense equally among its selected travelers. The payer can be excluded. The ledger stores amounts as integer paise and assigns leftover paise in traveler order.

## Local setup

Use Node.js 20.9 or later.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To enable AI import, copy `.env.example` to `.env.local`, set `GEMINI_API_KEY`, and restart the server. The default model is `gemini-3.5-flash-lite`. Set `GEMINI_MODEL` to override it.

```sh
npm test
npm run build
```

For Vercel, import the standalone repository as a Next.js project and configure `GEMINI_API_KEY` as a server environment variable. The key is read by the import route. The note and traveler names are sent to Gemini.

## Assignment coverage

| Requirement | Implementation |
| --- | --- |
| React and Next.js | App Router routes for Overview, AI import, and Trip settings. Functional JSX components use props, reusable expense fields, and conditional and list rendering. |
| State and forms | Controlled inputs, validation, event handlers, `useState`, and `useEffect`. `TripProvider` shares trip state via `createContext` and `useContext` and persists it in local storage. |
| Tailwind CSS | Tailwind utilities and reusable styles with responsive Grid and Flexbox layouts. |
| REST and CRUD | `fetch` calls `POST /api/import` and handles waiting and error states. The ledger supports adding, viewing, editing, and deleting expenses. |
| Meaningful AI | Gemini resolves the selected author, extracts structured expense drafts, and flags unclear splits for review. Saving requires an explicit action. |

## Credits

[Goa banner photograph on Unsplash](https://images.unsplash.com/photo-1705044891058-8587734b75a9)
