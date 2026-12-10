# Slipp — Architecture

## Shared backend
Both apps talk to **one Supabase project**. There is no separate API server; the apps use
the Supabase client (RLS-protected) for reads/writes, and **edge functions** for the three
operations that need secrets or heavy work:

| Concern | Where | Why |
|---|---|---|
| Auth | Supabase Auth | One identity across mobile + web |
| Data | Postgres + RLS | Multi-tenant; a user only sees their business's rows |
| Images | Storage bucket `receipts` | Shared URLs both apps read |
| OCR extraction | `extract-receipt` edge fn | Keeps the vision API key server-side |
| QuickBooks | `qbo-callback`, `qbo-sync` edge fns | OAuth tokens never touch the apps; sync is idempotent |

## Multi-tenancy & security
- Every domain row has `business_id`. Access is granted through `business_members`.
- `is_member(business_id)` (security-definer) powers every RLS policy.
- Integration tokens are only ever read by edge functions via the service-role key, never by the apps.
- Reporting views use `security_invoker = true` so they respect the caller's RLS.

## Data flow: capture → books
1. Mobile captures an image → uploads to Storage (`receipts` bucket).
2. App calls `extract-receipt` → structured fields + per-field confidence.
3. Review screen shows fields; low-confidence ones are flagged; user edits + picks category.
4. Save writes a `receipts` row (+ `receipt_line_items`). `checkReclaimable()` sets `tax_invoice_valid`.
5. If QuickBooks is connected, `qbo-sync` posts a Purchase (idempotent via `sync_logs`) and flips status to `synced`.
6. Dashboards read the reporting views; `@slipp/logic` computes health, tips, and category splits.

## Shared code (`packages/`)
Written once, imported by both apps — this is what keeps the two surfaces consistent and
makes the money/tax logic unit-testable in isolation:
- `types` — domain + aggregate shapes
- `validation` — KRA PIN regex, receipt-draft schema (subtotal + VAT == total)
- `logic` — `splitInclusive`/`applyExclusive` (VAT), `checkReclaimable` (ETIMS), `financialHealth`, `generateBudgetTips`
- `api` — Supabase client factory + typed data-access functions

## Build pipeline (who built what)
- **Opus** — schema, RLS, shared packages, OCR + QuickBooks edge functions, review gates.
- **Sonnet** — scaffolding and porting the 23 prototype screens against the established patterns.
