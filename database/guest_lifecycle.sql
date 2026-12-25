create schema if not exists private;
create table private.maisword_guest_leases (
 player uuid primary key references auth.users(id) on delete cascade,
 ticket uuid not null unique default gen_random_uuid()
);
revoke all on private.maisword_guest_leases from public, anon, authenticated;
create or replace function public.maisword_claim_guest() returns uuid
language plpgsql security definer set search_path='' as $$
declare result uuid;
begin
 insert into private.maisword_guest_leases as l(player)
 select id from auth.users
 where id=auth.uid() and raw_app_meta_data->>'guest'='true'
 and email ~ '^ranger[0-9a-f]{12}@guest\.maikasword\.invalid$'
 on conflict(player) do update set ticket=gen_random_uuid()
 returning ticket into result;
 return result;
end $$;
revoke all on function public.maisword_claim_guest() from public,anon;
grant execute on function public.maisword_claim_guest() to authenticated;

create or replace function public.maisword_expire_guest(lease uuid) returns boolean
language plpgsql security definer set search_path='' as $$
declare guest_id uuid;
begin
 select player into guest_id from private.maisword_guest_leases where ticket=lease for update;
 if guest_id is null then return false; end if;
 delete from auth.users where id=guest_id and raw_app_meta_data->>'guest'='true'
 and email ~ '^ranger[0-9a-f]{12}@guest\.maikasword\.invalid$'
 and not exists(select 1 from auth.identities where user_id=guest_id and provider<>'email');
 return found;
end $$;
revoke all on function public.maisword_expire_guest(uuid) from public,authenticated;
grant execute on function public.maisword_expire_guest(uuid) to anon;