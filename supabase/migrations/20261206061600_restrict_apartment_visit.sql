-- Apply after the production web service has switched to aptmap_visit_server.
revoke execute on function public.aptmap_visit(text) from public, anon, authenticated;
revoke insert, update, delete, truncate, references, trigger
on public.aptmap_visit_day, public.aptmap_visitor from public, anon, authenticated;
notify pgrst, 'reload schema';
