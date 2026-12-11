-- Atomic tenant bootstrap.
-- Creating a business and then SELECTing its id fails under RLS, because the
-- businesses_select policy (is_member) is not satisfied until the membership
-- row exists. This SECURITY DEFINER function creates both atomically and
-- returns the business id, so a brand-new user can bootstrap their account.

create or replace function public.ensure_business(p_name text default 'My Business')
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_bid uuid;
begin
  if v_uid is null then
    raise exception 'not authenticated';
  end if;

  select bm.business_id into v_bid
  from public.business_members bm
  where bm.user_id = v_uid
  limit 1;

  if v_bid is not null then
    return v_bid;
  end if;

  insert into public.businesses (name)
  values (coalesce(nullif(p_name, ''), 'My Business'))
  returning id into v_bid;

  insert into public.business_members (business_id, user_id, role)
  values (v_bid, v_uid, 'owner'::public.member_role);

  return v_bid;
end;
$$;

revoke all on function public.ensure_business(text) from public, anon;
grant execute on function public.ensure_business(text) to authenticated;
