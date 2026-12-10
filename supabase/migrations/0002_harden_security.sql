-- Security hardening: move the RLS helper out of the API-exposed public schema
-- and pin search_path on both functions (clears Supabase security advisor warnings).

create schema if not exists private;
grant usage on schema private to anon, authenticated;

create or replace function private.is_member(b uuid) returns boolean as $$
  select exists (
    select 1 from public.business_members m
    where m.business_id = b and m.user_id = auth.uid()
  );
$$ language sql security definer stable set search_path = '';

grant execute on function private.is_member(uuid) to anon, authenticated;

-- Recreate every policy to reference private.is_member.
drop policy businesses_select on businesses;
drop policy businesses_update on businesses;
drop policy members_select on business_members;
drop policy members_insert on business_members;
drop policy members_delete on business_members;
drop policy categories_select on categories;
drop policy categories_cud on categories;
drop policy receipts_all on receipts;
drop policy line_items_all on receipt_line_items;
drop policy budgets_all on budgets;
drop policy integrations_all on integrations;
drop policy sync_logs_select on sync_logs;

create policy businesses_select on businesses for select using (private.is_member(id));
create policy businesses_update on businesses for update using (private.is_member(id));

create policy members_select on business_members for select using (private.is_member(business_id));
create policy members_insert on business_members for insert with check (user_id = auth.uid() or private.is_member(business_id));
create policy members_delete on business_members for delete using (private.is_member(business_id));

create policy categories_select on categories for select
  using (business_id is null or private.is_member(business_id));
create policy categories_cud on categories for all
  using (business_id is not null and private.is_member(business_id))
  with check (business_id is not null and private.is_member(business_id));

create policy receipts_all on receipts for all
  using (private.is_member(business_id)) with check (private.is_member(business_id));

create policy line_items_all on receipt_line_items for all
  using (exists (select 1 from receipts r where r.id = receipt_id and private.is_member(r.business_id)))
  with check (exists (select 1 from receipts r where r.id = receipt_id and private.is_member(r.business_id)));

create policy budgets_all on budgets for all
  using (private.is_member(business_id)) with check (private.is_member(business_id));

create policy integrations_all on integrations for all
  using (private.is_member(business_id)) with check (private.is_member(business_id));

create policy sync_logs_select on sync_logs for select using (private.is_member(business_id));

drop function public.is_member(uuid);

create or replace function public.set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end; $$ language plpgsql set search_path = '';
