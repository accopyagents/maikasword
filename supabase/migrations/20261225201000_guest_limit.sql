create table public.maika_guest_limit(bucket bigint, k text, hits int, primary key(bucket,k));
alter table public.maika_guest_limit enable row level security;
revoke all on public.maika_guest_limit from public,anon,authenticated;
create function public.maika_guest_allowed(ip_hash text) returns boolean language plpgsql set search_path='' as $$
declare b bigint:=floor(extract(epoch from now())/3600); n int;
begin
 delete from public.maika_guest_limit where bucket<b-1;
 insert into public.maika_guest_limit as l values(b,'global',1) on conflict(bucket,k) do update set hits=l.hits+1 returning hits into n;
 if n>500 then return false; end if;
 insert into public.maika_guest_limit as l values(b,ip_hash,1) on conflict(bucket,k) do update set hits=l.hits+1 returning hits into n;
 return n<=8;
end $$;
revoke execute on function public.maika_guest_allowed(text) from public,anon,authenticated;
grant execute on function public.maika_guest_allowed(text) to service_role;
grant select,insert,update,delete on public.maika_guest_limit to service_role;