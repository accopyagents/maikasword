create table private.maisword_names(
 owner_id uuid primary key references auth.users(id) on delete cascade,
 handle text not null check(handle ~ '^[A-Za-z][A-Za-z0-9_]{2,15}$')
);
create unique index maisword_names_lower on private.maisword_names(lower(handle));
revoke all on private.maisword_names from public,authenticated,anon;
create function public.maisword_name(chosen text default null, guest_ticket uuid default null)
returns text language plpgsql security definer set search_path='' as $$
declare result text;
begin
 if auth.uid() is null then return null; end if;
 select handle into result from private.maisword_names where owner_id=auth.uid();
 if guest_ticket is not null then
  if result is not null or not exists(select 1 from auth.identities where user_id=auth.uid() and provider='google') then return null; end if;
  update private.maisword_names set owner_id=auth.uid()
   where owner_id=(select player from private.maisword_guest_leases where ticket=guest_ticket)
   returning handle into result;
 elsif result is null and chosen ~ '^[A-Za-z][A-Za-z0-9_]{2,15}$' then
  insert into private.maisword_names(owner_id,handle) values(auth.uid(),chosen)
  on conflict do nothing returning handle into result;
 end if;
 return result;
end $$;
revoke all on function public.maisword_name(text,uuid) from public,anon;
grant execute on function public.maisword_name(text,uuid) to authenticated;
create function public.maisword_login_email(chosen text) returns text language sql stable security definer set search_path='' as $$
select u.email from auth.users u join private.maisword_names n on n.owner_id=u.id
where lower(n.handle)=lower(chosen) and coalesce(u.raw_app_meta_data->>'guest','false')<>'true'
$$;
revoke all on function public.maisword_login_email(text) from public,anon,authenticated;
grant execute on function public.maisword_login_email(text) to service_role;