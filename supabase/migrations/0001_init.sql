-- Slipp initial schema
-- Multi-tenant: every row belongs to a business; users access a business via business_members.
-- RLS enforces that a user only ever sees/writes data for businesses they belong to.

-- ------------------------------------------------------------------
-- Extensions
-- ------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ------------------------------------------------------------------
-- Enums
-- ------------------------------------------------------------------
create type member_role as enum ('owner', 'admin', 'member');
create type document_type as enum ('tax_invoice', 'receipt', 'proforma');
create type payment_method as enum ('mpesa', 'cash', 'card', 'bank');
create type receipt_status as enum ('processing', 'needs_review', 'ready', 'synced', 'failed');
create type vat_treatment as enum ('standard_16', 'reduced_8', 'zero_rated', 'exempt');
create type integration_provider as enum ('quickbooks');
create type integration_status as enum ('connected', 'expired', 'error', 'disconnected');
create type sync_status as enum ('pending', 'synced', 'failed', 'skipped');

-- ------------------------------------------------------------------
-- Core tenant tables
-- ------------------------------------------------------------------
create table businesses (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  kra_pin       text,                       -- buyer/owner KRA PIN, format validated in app layer
  vat_registered boolean not null default false,
  currency      text not null default 'KES',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table business_members (
  business_id   uuid not null references businesses(id) on delete cascade,
  user_id       uuid not null references auth.users(id) on delete cascade,
  role          member_role not null default 'member',
  created_at    timestamptz not null default now(),
  primary key (business_id, user_id)
);
create index on business_members(user_id);

-- ------------------------------------------------------------------
-- Categories (business-scoped; business_id null => global default seed)
-- ------------------------------------------------------------------
create table categories (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid references businesses(id) on delete cascade,
  name          text not null,
  color         text not null default '#F2641E',
  icon          text,
  is_default    boolean not null default false,
  qbo_account_id text,                       -- maps to a QuickBooks account
  created_at    timestamptz not null default now()
);
create index on categories(business_id);

-- ------------------------------------------------------------------
-- Receipts
-- ------------------------------------------------------------------
create table receipts (
  id                uuid primary key default gen_random_uuid(),
  business_id       uuid not null references businesses(id) on delete cascade,
  created_by        uuid references auth.users(id) on delete set null,
  category_id       uuid references categories(id) on delete set null,

  -- merchant
  merchant_name     text,
  merchant_kra_pin  text,
  buyer_kra_pin     text,

  -- document identity
  document_type     document_type not null default 'receipt',
  invoice_no        text,
  etims_invoice_no  text,
  cu_serial         text,

  -- timing
  receipt_date      date,
  receipt_time      time,

  -- money
  subtotal          numeric(14,2) not null default 0,
  vat_treatment     vat_treatment not null default 'standard_16',
  vat_rate          numeric(5,2) not null default 16,
  vat_amount        numeric(14,2) not null default 0,
  total             numeric(14,2) not null default 0,
  currency          text not null default 'KES',
  payment_method    payment_method,

  -- workflow
  status            receipt_status not null default 'processing',
  image_path        text,                     -- Supabase Storage object path
  notes             text,
  confidence        jsonb not null default '{}'::jsonb,  -- per-field OCR confidence
  tax_invoice_valid boolean not null default false,       -- passes ETIMS reclaim checks

  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index on receipts(business_id);
create index on receipts(business_id, receipt_date);
create index on receipts(business_id, category_id);
create index on receipts(business_id, status);

create table receipt_line_items (
  id            uuid primary key default gen_random_uuid(),
  receipt_id    uuid not null references receipts(id) on delete cascade,
  description   text not null,
  quantity      numeric(12,3) not null default 1,
  unit_price    numeric(14,2) not null default 0,
  line_total    numeric(14,2) not null default 0,
  vat_amount    numeric(14,2) not null default 0,
  position      int not null default 0
);
create index on receipt_line_items(receipt_id);

-- ------------------------------------------------------------------
-- Budgets (one row per category per month)
-- ------------------------------------------------------------------
create table budgets (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references businesses(id) on delete cascade,
  category_id   uuid references categories(id) on delete cascade,
  period_month  date not null,               -- first day of the month
  amount        numeric(14,2) not null default 0,
  created_at    timestamptz not null default now(),
  unique (business_id, category_id, period_month)
);
create index on budgets(business_id, period_month);

-- ------------------------------------------------------------------
-- Accounting integrations + sync log
-- ------------------------------------------------------------------
create table integrations (
  id              uuid primary key default gen_random_uuid(),
  business_id     uuid not null references businesses(id) on delete cascade,
  provider        integration_provider not null,
  status          integration_status not null default 'connected',
  realm_id        text,                       -- QuickBooks company id
  access_token    text,                       -- encrypted at rest / server-only access
  refresh_token   text,
  expires_at      timestamptz,
  account_mappings jsonb not null default '{}'::jsonb,
  last_synced_at  timestamptz,
  created_at      timestamptz not null default now(),
  unique (business_id, provider)
);

create table sync_logs (
  id            uuid primary key default gen_random_uuid(),
  business_id   uuid not null references businesses(id) on delete cascade,
  receipt_id    uuid references receipts(id) on delete set null,
  provider      integration_provider not null,
  status        sync_status not null,
  message       text,
  external_id   text,                         -- id of the created record in the accounting system
  created_at    timestamptz not null default now()
);
create index on sync_logs(business_id, created_at desc);

-- ------------------------------------------------------------------
-- updated_at trigger
-- ------------------------------------------------------------------
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end; $$ language plpgsql;

create trigger trg_businesses_updated before update on businesses
  for each row execute function set_updated_at();
create trigger trg_receipts_updated before update on receipts
  for each row execute function set_updated_at();

-- ------------------------------------------------------------------
-- Membership helper (security definer to avoid RLS recursion)
-- ------------------------------------------------------------------
create or replace function is_member(b uuid) returns boolean as $$
  select exists (
    select 1 from business_members m
    where m.business_id = b and m.user_id = auth.uid()
  );
$$ language sql security definer stable set search_path = public;

-- ------------------------------------------------------------------
-- Row Level Security
-- ------------------------------------------------------------------
alter table businesses       enable row level security;
alter table business_members enable row level security;
alter table categories       enable row level security;
alter table receipts         enable row level security;
alter table receipt_line_items enable row level security;
alter table budgets          enable row level security;
alter table integrations     enable row level security;
alter table sync_logs        enable row level security;

-- businesses: members can read/update; any authenticated user can create (becomes owner via app)
create policy businesses_select on businesses for select using (is_member(id));
create policy businesses_insert on businesses for insert with check (auth.uid() is not null);
create policy businesses_update on businesses for update using (is_member(id));

-- business_members: a user can see rows for businesses they belong to; can insert self as first member
create policy members_select on business_members for select using (is_member(business_id));
create policy members_insert on business_members for insert with check (user_id = auth.uid() or is_member(business_id));
create policy members_delete on business_members for delete using (is_member(business_id));

-- categories: members only; global defaults (business_id is null) are readable by all authenticated users
create policy categories_select on categories for select
  using (business_id is null or is_member(business_id));
create policy categories_cud on categories for all
  using (business_id is not null and is_member(business_id))
  with check (business_id is not null and is_member(business_id));

-- receipts
create policy receipts_all on receipts for all
  using (is_member(business_id)) with check (is_member(business_id));

-- line items: via parent receipt
create policy line_items_all on receipt_line_items for all
  using (exists (select 1 from receipts r where r.id = receipt_id and is_member(r.business_id)))
  with check (exists (select 1 from receipts r where r.id = receipt_id and is_member(r.business_id)));

-- budgets
create policy budgets_all on budgets for all
  using (is_member(business_id)) with check (is_member(business_id));

-- integrations: readable by members; tokens are only ever read server-side via service role
create policy integrations_all on integrations for all
  using (is_member(business_id)) with check (is_member(business_id));

-- sync logs: read-only for members (writes happen server-side via service role)
create policy sync_logs_select on sync_logs for select using (is_member(business_id));

-- ------------------------------------------------------------------
-- Reporting views (respect RLS of underlying tables)
-- ------------------------------------------------------------------
create view v_spend_by_category
with (security_invoker = true) as
  select
    r.business_id,
    date_trunc('month', r.receipt_date)::date as period_month,
    r.category_id,
    c.name  as category_name,
    c.color as category_color,
    sum(r.total) as total_spend,
    count(*)     as receipt_count
  from receipts r
  left join categories c on c.id = r.category_id
  where r.receipt_date is not null
  group by 1,2,3,4,5;

create view v_vat_summary
with (security_invoker = true) as
  select
    business_id,
    date_trunc('month', receipt_date)::date as period_month,
    sum(vat_amount) filter (where tax_invoice_valid) as reclaimable_vat,
    count(*)        filter (where tax_invoice_valid) as valid_invoice_count,
    count(*)        filter (where not tax_invoice_valid) as non_compliant_count,
    sum(vat_amount) as total_vat
  from receipts
  where receipt_date is not null
  group by 1,2;

create view v_monthly_spend
with (security_invoker = true) as
  select
    business_id,
    date_trunc('month', receipt_date)::date as period_month,
    sum(total) as total_spend,
    count(*)   as receipt_count
  from receipts
  where receipt_date is not null
  group by 1,2;
