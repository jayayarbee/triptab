# TripTab

TripTab is a private workspace for recording group-trip expenses, reviewing AI-generated drafts from chat notes, and determining who owes whom. The Product Hunt inspiration is [Splitwise](https://www.producthunt.com/products/splitwise).

[Live app](https://triptab-delta.vercel.app/) · [Create an account](https://triptab-delta.vercel.app/signup)

## Local setup

1. Install Node.js 20.9 or later and run `npm ci`.
2. Create a Supabase project and run the [trip database migration](supabase/migrations/001_triptab.sql) and [private receipt storage migration](supabase/migrations/002_receipts.sql) in its SQL Editor.
3. Enable email and password sign-ups in Supabase Authentication. Set your site URL under **Authentication → URL Configuration**. For email verification, configure a custom SMTP provider and enable **Confirm email**.
4. Copy `.env.example` to `.env.local`. Set `TRIPTAB_SUPABASE_URL` and `TRIPTAB_SUPABASE_KEY` (publishable key).
5. Set `GEMINI_API_KEY` for AI import. The model defaults to `gemini-3.5-flash-lite`.
6. Run `npm run dev` and sign in at [localhost:3000](http://localhost:3000).

Use `npm test` for the automated tests and `npm run build` for the production build.

For Vercel, set the variables from `.env.example` in the production environment. Supabase row-level policies limit each signed-in account to its own trips and receipts. Keep `GEMINI_API_KEY` and any places API key in server-side environment variables.

For **Find place**, add `TRIPTAB_GOOGLE_MAPS_KEY` to `.env.local` and restart TripTab. For local testing, get a [Google Maps Demo Key](https://mapsplatform.google.com/maps-demo-key/) with a personal Google account. TripTab sends explicit search queries to Places API (New) and saves your typed label and the selected Google place ID. If no Google key is set, you can configure `TRIPTAB_GEOAPIFY_KEY` instead via [Geoapify My Projects](https://myprojects.geoapify.com/).

## Workflow

The first sign-in for each account creates a Goa sample with four travelers and ₹10,400 in expenses. The dashboard shows active and completed trips and lets you create additional trips. Open a trip to edit its settings and travelers, add or import expenses, and review suggested transfers.

Each trip has a base currency. Foreign-currency expenses retain the original amount, the rate from [Frankfurter](https://frankfurter.dev/), and the rate date. Equal splits use integer minor units and allocate remainders in traveler order. Expense dates, notes, and payment locations are searchable in the ledger. Record full or partial repayments from the suggested transfers and use payment history to undo an entry. Repayments update outstanding balances separately from trip spending.

Gemini interprets the note in the trip's base currency. Review and fix drafts before saving. Notes and traveler names are sent to Gemini.

The browser-only first version's data remains in its original browser storage. Supabase starts with its own sample ledger.

## Assignment coverage

| Requirement | Implementation |
| --- | --- |
| React and Next.js | App Router routes, JSX, reusable controls, and conditional rendering |
| State and forms | Hooks, Context, controlled forms, validation, and async save feedback |
| UI development | Tailwind CSS with responsive Grid and Flexbox layouts |
| API integration | REST endpoints for authentication, Supabase storage, exchange rates and draft import |
| AI integration | Gemini extracts editable expense drafts and flags unclear splits |

[Goa banner photograph on Unsplash](https://images.unsplash.com/photo-1705044891058-8587734b75a9)


Receipt photos are available on the expense form after applying the private Storage migration. The photo picker can use a phone camera or an existing image. TripTab resizes images before upload and loads receipts only for a signed-in owner. Open the app over HTTPS from your phone, or use localhost when running the server on the same device.
