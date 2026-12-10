# Slipp

Receipt capture, categorization, Kenyan VAT/ETIMS handling, and QuickBooks sync — a
mobile app (Expo/React Native) and a web dashboard (Next.js) that **share one Supabase backend**.

```
slipp/
├─ apps/
│  ├─ mobile/     Expo + expo-router (Android/iOS) — capture, review, dashboard
│  └─ web/        Next.js 14 App Router — analytics, budgets, VAT, reports
├─ packages/
│  ├─ types/      shared TypeScript domain types
│  ├─ validation/ zod schemas (KRA PIN, receipt draft, VAT math checks)
│  ├─ logic/      VAT math, ETIMS reclaim check, financial-health score, budget tips
│  └─ api/        Supabase client factory + data-access functions
└─ supabase/
   ├─ migrations/ schema + RLS + reporting views
   ├─ seed.sql    default categories
   └─ functions/  edge functions: extract-receipt (OCR), qbo-callback, qbo-sync
```

## Prerequisites
- Node 20+
- A Supabase project (free tier is fine)
- The **Expo Go** app on your phone (App Store / Play Store) for live preview
- (Later) Supabase CLI for migrations/functions, EAS CLI for store builds

## 1. Install
```bash
npm install
```

## 2. Configure environment
Copy `.env.example` to `.env` and fill in your Supabase values. The web app reads
`NEXT_PUBLIC_*` and the mobile app reads `EXPO_PUBLIC_*` — point **both at the same project**.
```bash
cp .env.example .env
```
Also create a per-app env file so the dev servers pick them up:
- `apps/web/.env.local` with `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `apps/mobile/.env` with `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY`

> The apps render with built-in demo data even before Supabase is configured, so you can
> preview the UI immediately and wire live data after.

## 3. Set up the database
Paste `supabase/migrations/0001_init.sql` then `supabase/seed.sql` into the Supabase SQL editor
(or `supabase db push` with the CLI). Create a **private Storage bucket named `receipts`**.

## 4. Run the web dashboard
```bash
npm run dev:web
```
Open http://localhost:3000 — it redirects to the Overview dashboard.

## 5. Preview the mobile app on your phone 📱
```bash
npm run dev:mobile
```
Expo prints a QR code. Open **Expo Go** on your phone and scan it (same Wi-Fi as your PC).
The app loads live with hot reload — edit a screen and it refreshes on the phone.

If your phone and PC aren't on the same network, run with a tunnel:
```bash
npm run dev:mobile -- --tunnel
```

## 6. Edge functions (OCR + QuickBooks)
Deploy with the Supabase CLI and set the secrets from `.env.example`:
```bash
supabase functions deploy extract-receipt
supabase functions deploy qbo-callback
supabase functions deploy qbo-sync
supabase secrets set ANTHROPIC_API_KEY=... QBO_CLIENT_ID=... QBO_CLIENT_SECRET=...
```

## Tests
```bash
node --import tsx --test packages/logic/src/health.test.ts
```

## The three dashboard features
- **Budget optimization tips** — `generateBudgetTips()` in `packages/logic`
- **Financial-health gauge (animated)** — `financialHealth()` in `packages/logic`
- **Category breakdown, month-filterable** — Overview page (web) and Dashboard tab (mobile)

All three are computed by the shared `@slipp/logic` package, so web and mobile show the same numbers.
