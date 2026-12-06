create schema if not exists aptmap_internal;
revoke all on schema aptmap_internal from public, anon, authenticated;
create table if not exists aptmap_internal.visit_config (
  singleton boolean primary key default true check (singleton),
  token_hash text not null check (token_hash ~ '^[a-f0-9]{64}$')
);
revoke all on aptmap_internal.visit_config from public, anon, authenticated;

create or replace function public.aptmap_visit_server(p_vid text, p_token text)
returns json
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_token is null or pg_catalog.length(p_token) <> 64 or not exists (
    select 1 from aptmap_internal.visit_config
    where token_hash = pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(p_token, 'UTF8')), 'hex')
  ) then
    raise insufficient_privilege using message = 'Apartment visit authorization required';
  end if;
  if p_vid is not null then
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_vid, 5714));
  end if;
  return public.aptmap_visit(p_vid);
end;
$function$;

revoke all on function public.aptmap_visit_server(text, text) from public, anon, authenticated;
grant execute on function public.aptmap_visit_server(text, text) to anon;
notify pgrst, 'reload schema';
